const Booking = require('../models/Booking');
const AppointmentSlot = require('../models/AppointmentSlot');
const Service = require('../models/Service');
const Event = require('../models/Event');
const queue = require('../services/queue');
const { HttpError, asyncHandler, escapeRegex } = require('../utils/http');

const withPosition = async (b) => ({ ...b.toObject(), queuePosition: await queue.queuePosition(b) });

exports.create = asyncHandler(async (req, res) => {
  const { type, resourceId } = req.body;
  if (!['appointment', 'ticket'].includes(type)) throw new HttpError(400, 'type must be appointment or ticket');
  if (typeof resourceId !== 'string' || !/^[a-f\d]{24}$/i.test(resourceId)) throw new HttpError(400, 'Invalid resourceId');
  const quantity = type === 'appointment' ? 1 : Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) throw new HttpError(400, 'Choose 1 to 10 tickets');

  // Price and title always come from the database, never from the browser
  let title;
  let price;
  if (type === 'ticket') {
    const event = await Event.findById(resourceId);
    if (!event) throw new HttpError(404, 'Event not found');
    ({ title, price } = event);
  } else {
    const slot = await AppointmentSlot.findById(resourceId);
    const service = slot && (await Service.findById(slot.service));
    if (!service || !service.isActive) throw new HttpError(404, 'Slot not found');
    title = service.name;
    price = service.price;
  }
  const booking = await queue.createBooking({ user: req.user, type, resourceId, quantity, title, price });
  res.status(201).json(await withPosition(await Booking.findById(booking._id)));
});

exports.mine = asyncHandler(async (req, res) => {
  const list = await Booking.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(await Promise.all(list.map(withPosition)));
});

exports.one = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  // Customers can only see their own booking
  if (!booking || (req.user.role !== 'admin' && String(booking.user) !== String(req.user._id))) {
    throw new HttpError(404, 'Booking not found');
  }
  res.json(await withPosition(booking));
});

exports.cancel = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  const isAdmin = req.user.role === 'admin';
  if (!booking || (!isAdmin && String(booking.user) !== String(req.user._id))) throw new HttpError(404, 'Booking not found');
  res.json(await queue.cancelBooking(booking._id, { byAdmin: isAdmin }));
});

// Admin: every booking, with filters
exports.all = asyncHandler(async (req, res) => {
  const filter = {};
  if (['confirmed', 'waitlisted', 'cancelled'].includes(req.query.status)) filter.status = req.query.status;
  if (['appointment', 'ticket'].includes(req.query.type)) filter.type = req.query.type;
  if (req.query.search) {
    const pattern = { $regex: escapeRegex(req.query.search), $options: 'i' };
    filter.$or = [{ reference: pattern }, { title: pattern }];
  }
  const list = await Booking.find(filter).sort({ createdAt: -1 }).limit(300).populate('user', 'name email phone');
  res.json(list);
});

// Admin: waiting list in FCFS order for each slot/event
exports.waiting = asyncHandler(async (req, res) => {
  const list = await Booking.find({ status: 'waitlisted', startsAt: { $gt: new Date() } })
    .sort({ startsAt: 1, resourceId: 1, sequence: 1 })
    .populate('user', 'name email');
  const counts = {};
  res.json(list.map((b) => {
    const key = String(b.resourceId);
    counts[key] = (counts[key] || 0) + 1;
    return { ...b.toObject(), queuePosition: counts[key] };
  }));
});
