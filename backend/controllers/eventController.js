const Event = require('../models/Event');
const queue = require('../services/queue');
const { HttpError, asyncHandler, pick, escapeRegex } = require('../utils/http');

const FIELDS = ['title', 'description', 'category', 'venue', 'startsAt', 'price', 'capacity'];
// Hide the queue engine's internal fields from the public
const view = (e) => {
  const { lockToken, lockedUntil, nextSequence, __v, ...rest } = e.toObject();
  return rest;
};

// Ticket availability: upcoming events with seats left
exports.list = asyncHandler(async (req, res) => {
  const filter = { isActive: true, startsAt: { $gt: new Date() } };
  if (req.query.search) filter.title = { $regex: escapeRegex(req.query.search), $options: 'i' };
  if (req.query.category) filter.category = String(req.query.category);
  const events = await Event.find(filter).sort({ startsAt: 1 }).limit(200);
  res.json(events.map(view));
});

exports.create = asyncHandler(async (req, res) => {
  if (!(new Date(req.body.startsAt) > new Date())) throw new HttpError(400, 'Choose a date and time in the future');
  res.status(201).json(view(await Event.create(pick(req.body, FIELDS))));
});

exports.update = asyncHandler(async (req, res) => {
  const changes = pick(req.body, FIELDS);
  if (changes.startsAt && !(new Date(changes.startsAt) > new Date())) throw new HttpError(400, 'Choose a date and time in the future');
  res.json(view(await queue.updateResource('ticket', req.params.id, changes)));
});

exports.remove = asyncHandler(async (req, res) => {
  await queue.closeResource('ticket', req.params.id);
  res.json({ message: 'Event deleted' });
});
