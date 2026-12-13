const Booking = require('../models/Booking');
const User = require('../models/User');
const Service = require('../models/Service');
const Event = require('../models/Event');
const AppointmentSlot = require('../models/AppointmentSlot');
const ContactMessage = require('../models/ContactMessage');
const { asyncHandler, requireStrings, pick } = require('../utils/http');

exports.analytics = asyncHandler(async (req, res) => {
  const upcoming = { isActive: true, startsAt: { $gt: new Date() } };
  const [totalBookings, confirmed, waitlisted, cancelled, customers, services, events, slots, paid] = await Promise.all([
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'confirmed' }),
    Booking.countDocuments({ status: 'waitlisted' }),
    Booking.countDocuments({ status: 'cancelled' }),
    User.countDocuments({ role: 'customer' }),
    Service.countDocuments({ isActive: true }),
    Event.find(upcoming),
    AppointmentSlot.find(upcoming),
    Booking.find({ status: 'confirmed' }).select('amount'),
  ]);
  const free = (list) => list.reduce((sum, r) => sum + Math.max(r.capacity - r.bookedCount, 0), 0);

  // Bookings made on each of the last 7 days (UTC days), for the bar chart
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const from = new Date();
    from.setUTCHours(0, 0, 0, 0);
    from.setUTCDate(from.getUTCDate() - i);
    const to = new Date(from.getTime() + 86400000);
    days.push({ date: from.toISOString().slice(0, 10), count: await Booking.countDocuments({ createdAt: { $gte: from, $lt: to } }) });
  }

  res.json({
    totalBookings, confirmed, waitlisted, cancelled, customers, services,
    upcomingEvents: events.length,
    availableTickets: free(events),
    availableSlots: free(slots),
    revenue: paid.reduce((sum, b) => sum + b.amount, 0),
    days,
    eventFill: events.slice(0, 8).map((e) => ({ title: e.title, booked: e.bookedCount, capacity: e.capacity, waiting: e.waitingCount })),
  });
});

exports.contact = asyncHandler(async (req, res) => {
  requireStrings(req.body, ['name', 'email', 'message']);
  await ContactMessage.create(pick(req.body, ['name', 'email', 'message']));
  res.status(201).json({ message: 'Thank you. We have received your message.' });
});

exports.messages = asyncHandler(async (req, res) => {
  res.json(await ContactMessage.find().sort({ createdAt: -1 }).limit(100));
});
