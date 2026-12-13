const Service = require('../models/Service');
const AppointmentSlot = require('../models/AppointmentSlot');
const queue = require('../services/queue');
const { HttpError, asyncHandler, pick, escapeRegex } = require('../utils/http');

const FIELDS = ['name', 'description', 'category', 'duration', 'price'];
const view = (s) => ({ _id: s._id, service: s.service, startsAt: s.startsAt, capacity: s.capacity, bookedCount: s.bookedCount, waitingCount: s.waitingCount });

exports.list = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.search) filter.name = { $regex: escapeRegex(req.query.search), $options: 'i' };
  if (req.query.category) filter.category = String(req.query.category);
  res.json(await Service.find(filter).sort({ name: 1 }));
});

exports.create = asyncHandler(async (req, res) => {
  res.status(201).json(await Service.create(pick(req.body, FIELDS)));
});

exports.update = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, { $set: pick(req.body, FIELDS) }, { returnDocument: 'after', runValidators: true });
  if (!service) throw new HttpError(404, 'Service not found');
  res.json(service);
});

// "Delete" hides the service (history is kept) and cancels future bookings
exports.remove = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, { $set: { isActive: false } }, { returnDocument: 'after' });
  if (!service) throw new HttpError(404, 'Service not found');
  for (const slot of await AppointmentSlot.find({ service: service._id, isActive: true })) {
    await queue.closeResource('appointment', slot._id);
  }
  res.json({ message: 'Service deleted' });
});

// Appointment availability: upcoming slots, optionally for one service or date
exports.slots = asyncHandler(async (req, res) => {
  const filter = { isActive: true, startsAt: { $gt: new Date() } };
  if (req.query.service) filter.service = String(req.query.service);
  if (req.query.from && req.query.to) {
    const from = new Date(String(req.query.from));
    const to = new Date(String(req.query.to));
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) throw new HttpError(400, 'Invalid date');
    filter.startsAt = { $gte: new Date(Math.max(from, Date.now())), $lt: to };
  }
  const slots = await AppointmentSlot.find(filter).sort({ startsAt: 1 }).limit(500).populate('service', 'name price duration category');
  res.json(slots.map(view));
});

exports.createSlot = asyncHandler(async (req, res) => {
  const { service, startsAt, capacity } = req.body;
  const parent = await Service.findById(service);
  if (!parent || !parent.isActive) throw new HttpError(404, 'Service not found');
  if (!(new Date(startsAt) > new Date())) throw new HttpError(400, 'Choose a date and time in the future');
  // A removed slot at the same time is opened again
  const old = await AppointmentSlot.findOne({ service, startsAt: new Date(startsAt) });
  if (old && !old.isActive) return res.status(201).json(view(await queue.updateResource('appointment', old._id, { capacity, isActive: true })));
  if (old) throw new HttpError(409, 'A slot already exists at that time');
  res.status(201).json(view(await AppointmentSlot.create({ service, startsAt, capacity })));
});

exports.updateSlot = asyncHandler(async (req, res) => {
  const changes = pick(req.body, ['startsAt', 'capacity']);
  if (changes.startsAt && !(new Date(changes.startsAt) > new Date())) throw new HttpError(400, 'Choose a date and time in the future');
  res.json(view(await queue.updateResource('appointment', req.params.id, changes)));
});

exports.removeSlot = asyncHandler(async (req, res) => {
  await queue.closeResource('appointment', req.params.id);
  res.json({ message: 'Slot removed' });
});
