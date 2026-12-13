// End-to-end API tests. Needs a running MongoDB.
// Uses a separate database, which is emptied before and after the run.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-secret';
process.env.CANCEL_CUTOFF_HOURS = '2';
const app = require('../app');
const User = require('../models/User');
const WaitingList = require('../models/WaitingList');

let server;
let base;
let admin;
const customers = [];

async function api(method, path, body, token) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const soon = (days) => new Date(Date.now() + days * 86400000).toISOString();
const makeEvent = async (capacity, title = 'Test Event') =>
  (await api('POST', '/events', { title, description: 'd', category: 'c', venue: 'v', startsAt: soon(5), price: 100, capacity }, admin)).body;
const book = (event, user, quantity = 1) => api('POST', '/bookings', { type: 'ticket', resourceId: event._id, quantity }, user);
const available = async (id) => (await api('GET', '/events')).body.find((e) => e._id === id);
const mine = async (user, id) => (await api('GET', '/bookings/mine', null, user)).body.find((b) => b.resourceId === id);

before(async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/queuebook_test', { serverSelectionTimeoutMS: 8000 });
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
  await User.create({ name: 'Admin', email: 'admin@test.local', password: await bcrypt.hash('AdminPass123', 4), role: 'admin' });
  admin = (await api('POST', '/auth/login', { email: 'admin@test.local', password: 'AdminPass123' })).body.token;
  for (let i = 0; i < 12; i += 1) {
    const res = await api('POST', '/auth/register', { name: `User ${i}`, email: `u${i}@test.local`, password: 'Password123' });
    customers.push(res.body.token);
  }
});

after(async () => {
  server?.close();
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('registration never returns a password or grants admin', async () => {
  const res = await api('POST', '/auth/register', { name: 'X', email: 'x@test.local', password: 'Password123', role: 'admin' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'customer');
  assert.equal(res.body.user.password, undefined);
});

test('private and admin routes are protected', async () => {
  assert.equal((await api('GET', '/bookings/mine')).status, 401);
  assert.equal((await api('GET', '/admin/analytics', null, customers[0])).status, 403);
  assert.equal((await api('POST', '/auth/login', { email: { $ne: null }, password: 'x' })).status, 400);
});

test('12 simultaneous requests for 5 seats never overbook', async () => {
  const event = await makeEvent(5);
  const results = await Promise.all(customers.map((c) => book(event, c)));
  assert.equal(results.filter((r) => r.body.status === 'confirmed').length, 5);
  assert.equal(results.filter((r) => r.body.status === 'waitlisted').length, 7);
  assert.equal(new Set(results.map((r) => r.body.reference)).size, 12);
  assert.equal((await available(event._id)).bookedCount, 5);
  // the first five sequence numbers are the confirmed ones
  for (const r of results) assert.equal(r.body.status === 'confirmed', r.body.sequence <= 5);
});

test('a duplicate booking is refused, even when sent twice at once', async () => {
  const event = await makeEvent(5);
  const statuses = (await Promise.all([book(event, customers[0]), book(event, customers[0])])).map((r) => r.status).sort();
  assert.deepEqual(statuses, [201, 409]);
});

test('cancelling promotes the next customer in order', async () => {
  const event = await makeEvent(1);
  const first = (await book(event, customers[0])).body;
  await book(event, customers[1]);
  const third = (await book(event, customers[2])).body;
  assert.equal(third.queuePosition, 2);
  assert.equal((await api('PATCH', `/bookings/${first._id}/cancel`, {}, customers[0])).status, 200);
  assert.equal((await mine(customers[1], event._id)).status, 'confirmed');
  assert.equal((await mine(customers[2], event._id)).queuePosition, 1);
  assert.equal((await WaitingList.countDocuments({ resourceId: event._id, status: 'promoted' })), 1);
});

test('a small request cannot jump ahead of a larger one that is waiting', async () => {
  const event = await makeEvent(3);
  await book(event, customers[0], 2);
  assert.equal((await book(event, customers[1], 2)).body.status, 'waitlisted');
  assert.equal((await book(event, customers[2], 1)).body.status, 'waitlisted');
});

test('raising capacity promotes; lowering below confirmed is refused', async () => {
  const event = await makeEvent(1);
  await book(event, customers[0]);
  await book(event, customers[1]);
  assert.equal((await api('PUT', `/events/${event._id}`, { capacity: 2 }, admin)).status, 200);
  assert.equal((await mine(customers[1], event._id)).status, 'confirmed');
  assert.equal((await api('PUT', `/events/${event._id}`, { capacity: 1 }, admin)).status, 400);
});

test('appointment booking works and customers cannot cancel others', async () => {
  const service = (await api('POST', '/services', { name: 'Cut', description: 'd', category: 'c', duration: 30, price: 50 }, admin)).body;
  const slot = (await api('POST', '/slots', { service: service._id, startsAt: soon(2), capacity: 1 }, admin)).body;
  const booking = await api('POST', '/bookings', { type: 'appointment', resourceId: slot._id }, customers[0]);
  assert.equal(booking.body.status, 'confirmed');
  assert.equal((await api('PATCH', `/bookings/${booking.body._id}/cancel`, {}, customers[1])).status, 404);
  assert.equal((await api('DELETE', `/services/${service._id}`, null, admin)).status, 200);
  assert.equal((await mine(customers[0], slot._id)).status, 'cancelled');
});

test('admin analytics and contact form respond', async () => {
  const stats = (await api('GET', '/admin/analytics', null, admin)).body;
  assert.ok(stats.totalBookings > 0);
  assert.equal(stats.days.length, 7);
  assert.equal((await api('POST', '/contact', { name: 'A', email: 'a@b.co', message: 'Hello' })).status, 201);
  assert.equal((await api('GET', '/admin/messages', null, admin)).body.length, 1);
  assert.equal((await api('GET', '/admin/waiting-list', null, admin)).status, 200);
});
