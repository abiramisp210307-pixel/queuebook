// The First Come, First Served engine. Every change to seats goes through here.
const crypto = require('crypto');
const Booking = require('../models/Booking');
const WaitingList = require('../models/WaitingList');
const AppointmentSlot = require('../models/AppointmentSlot');
const Event = require('../models/Event');
const { HttpError } = require('../utils/http');

const LOCK_MS = 30000; // a crashed request cannot hold a lock longer than this
const chains = new Map(); // one in-memory line per slot/event
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const modelFor = (type) => (type === 'appointment' ? AppointmentSlot : Event);

// Lock stored in MongoDB, so two server copies cannot change the same seats together.
async function acquireLock(Model, id) {
  const token = crypto.randomUUID();
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const now = new Date();
    // findOneAndUpdate is atomic: only one caller can match a free lock
    const doc = await Model.findOneAndUpdate(
      { _id: id, $or: [{ lockedUntil: null }, { lockedUntil: { $lt: now } }] },
      { $set: { lockToken: token, lockedUntil: new Date(now.getTime() + LOCK_MS) } },
      { returnDocument: 'after' }
    );
    if (doc) return { doc, token };
    if (!(await Model.findById(id))) throw new HttpError(404, 'Not found');
    await sleep(10 + Math.random() * 30);
  }
  throw new HttpError(503, 'The system is busy. Please try again');
}

// Runs "work" for one slot/event at a time, in the order requests arrived.
function withResourceLock(type, id, work) {
  const key = `${type}:${id}`;
  const previous = chains.get(key) || Promise.resolve();
  const run = previous.catch(() => {}).then(async () => {
    const Model = modelFor(type);
    const { doc, token } = await acquireLock(Model, id);
    try {
      return await work(doc, Model);
    } finally {
      await Model.updateOne({ _id: id, lockToken: token }, { $set: { lockToken: null, lockedUntil: null } });
    }
  });
  chains.set(key, run);
  const cleanup = () => { if (chains.get(key) === run) chains.delete(key); };
  run.then(cleanup, cleanup);
  return run;
}

const newReference = () =>
  `QB-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

const takenSeats = async (resourceId) =>
  (await Booking.find({ resourceId, status: 'confirmed' })).reduce((sum, b) => sum + b.quantity, 0);

// Promotes waiting customers strictly in order, then refreshes the counters.
// Call only while holding the lock.
async function reconcile(Model, resource) {
  let taken = await takenSeats(resource._id);
  const waiting = await Booking.find({ resourceId: resource._id, status: 'waitlisted' }).sort({ sequence: 1 });
  let stillWaiting = waiting.length;
  if (resource.isActive && resource.startsAt > new Date()) {
    for (const booking of waiting) {
      // Stop at the first customer who does not fit: nobody may jump the queue
      if (taken + booking.quantity > resource.capacity) break;
      await Booking.updateOne({ _id: booking._id }, { $set: { status: 'confirmed', confirmedAt: new Date() } });
      await WaitingList.updateOne({ booking: booking._id }, { $set: { status: 'promoted', promotedAt: new Date() } });
      taken += booking.quantity;
      stillWaiting -= 1;
    }
  }
  await Model.updateOne({ _id: resource._id }, { $set: { bookedCount: taken, waitingCount: stillWaiting } });
}

async function createBooking({ user, type, resourceId, quantity, title, price }) {
  return withResourceLock(type, resourceId, async (resource, Model) => {
    if (!resource.isActive) throw new HttpError(404, 'This is no longer available');
    if (resource.startsAt <= new Date()) throw new HttpError(400, 'Booking has closed for this date');
    if (quantity > resource.capacity) throw new HttpError(400, `Only ${resource.capacity} places exist`);
    if (await Booking.findOne({ user: user._id, resourceId, active: true })) {
      throw new HttpError(409, 'You already have a booking for this. See My Bookings');
    }

    await reconcile(Model, resource); // earlier customers are always served first
    const taken = await takenSeats(resource._id);
    const someoneWaiting = await Booking.countDocuments({ resourceId, status: 'waitlisted' });
    const confirmed = !someoneWaiting && taken + quantity <= resource.capacity;

    // $inc is atomic, so every booking gets its own place in the order
    const updated = await Model.findByIdAndUpdate(resourceId, { $inc: { nextSequence: 1 } }, { returnDocument: 'after' });
    const booking = await Booking.create({
      reference: newReference(),
      user: user._id,
      type,
      resourceId,
      title,
      startsAt: resource.startsAt,
      quantity,
      amount: price * quantity,
      status: confirmed ? 'confirmed' : 'waitlisted',
      sequence: updated.nextSequence,
      confirmedAt: confirmed ? new Date() : undefined,
    });
    if (!confirmed) {
      await WaitingList.create({ booking: booking._id, user: user._id, resourceId, type, quantity, sequence: booking.sequence });
    }
    await reconcile(Model, resource);
    return booking;
  });
}

async function cancelBooking(bookingId, { byAdmin = false, reason } = {}) {
  const found = await Booking.findById(bookingId);
  if (!found) throw new HttpError(404, 'Booking not found');
  return withResourceLock(found.type, found.resourceId, async (resource, Model) => {
    const booking = await Booking.findById(bookingId); // re-read inside the lock
    if (booking.status === 'cancelled') throw new HttpError(409, 'Already cancelled');
    if (!byAdmin) {
      const hours = Number(process.env.CANCEL_CUTOFF_HOURS ?? 2);
      const cutoff = booking.status === 'confirmed' ? hours * 3600000 : 0;
      if (booking.startsAt.getTime() - cutoff <= Date.now()) {
        throw new HttpError(400, `Cancellation closes ${hours} hours before the start`);
      }
    }
    await Booking.updateOne(
      { _id: booking._id },
      { $set: { status: 'cancelled', active: false, cancelledAt: new Date(), cancelReason: reason || (byAdmin ? 'Cancelled by admin' : 'Cancelled by customer') } }
    );
    await WaitingList.updateOne({ booking: booking._id, status: 'waiting' }, { $set: { status: 'removed' } });
    await reconcile(Model, resource);
    return Booking.findById(bookingId);
  });
}

// Closes a slot or event and cancels everyone's booking for it.
async function closeResource(type, id) {
  return withResourceLock(type, id, async (resource, Model) => {
    await Model.updateOne({ _id: id }, { $set: { isActive: false, bookedCount: 0, waitingCount: 0 } });
    if (resource.startsAt > new Date()) {
      await Booking.updateMany(
        { resourceId: id, active: true },
        { $set: { status: 'cancelled', active: false, cancelledAt: new Date(), cancelReason: 'Removed by admin' } }
      );
      await WaitingList.updateMany({ resourceId: id, status: 'waiting' }, { $set: { status: 'removed' } });
    }
  });
}

// Edits a slot or event. Capacity can never drop below the seats already confirmed.
async function updateResource(type, id, changes) {
  return withResourceLock(type, id, async (resource, Model) => {
    const taken = await takenSeats(resource._id);
    if (changes.capacity !== undefined && Number(changes.capacity) < taken) {
      throw new HttpError(400, `${taken} places are already confirmed, so capacity cannot be lower`);
    }
    const updated = await Model.findByIdAndUpdate(id, { $set: changes }, { returnDocument: 'after', runValidators: true });
    if (changes.startsAt) await Booking.updateMany({ resourceId: id, active: true }, { $set: { startsAt: updated.startsAt } });
    await reconcile(Model, updated); // more capacity promotes waiting customers
    return Model.findById(id);
  });
}

// 1 = next in line.
async function queuePosition(booking) {
  if (booking.status !== 'waitlisted') return null;
  const ahead = await Booking.countDocuments({ resourceId: booking.resourceId, status: 'waitlisted', sequence: { $lt: booking.sequence } });
  return ahead + 1;
}

module.exports = { createBooking, cancelBooking, closeResource, updateResource, queuePosition };
