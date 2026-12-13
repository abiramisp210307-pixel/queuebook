// Every API address in one place. "protect" = logged in, "admin" = admin only.
const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const { protect, authorize } = require('../middleware/auth');
const auth = require('../controllers/authController');
const services = require('../controllers/serviceController');
const events = require('../controllers/eventController');
const bookings = require('../controllers/bookingController');
const admin = require('../controllers/adminController');

const limit = (max, message) =>
  rateLimit({ windowMs: 15 * 60 * 1000, limit: max, standardHeaders: true, legacyHeaders: false, message: { message }, skip: () => process.env.NODE_ENV === 'test' });
const authLimit = limit(20, 'Too many attempts. Try again in 15 minutes');
const writeLimit = limit(60, 'Too many requests. Please slow down');
const adminOnly = [protect, authorize('admin')];

router.get('/health', (req, res) => res.json({ ok: true, app: 'queuebook' }));

router.post('/auth/register', authLimit, auth.register);
router.post('/auth/login', authLimit, auth.login);
router.get('/auth/me', protect, auth.me);
router.put('/users/me', protect, writeLimit, auth.updateProfile);
router.get('/users', adminOnly, auth.listUsers);

router.get('/services', services.list);
router.post('/services', adminOnly, services.create);
router.put('/services/:id', adminOnly, services.update);
router.delete('/services/:id', adminOnly, services.remove);

router.get('/slots', services.slots);
router.post('/slots', adminOnly, services.createSlot);
router.put('/slots/:id', adminOnly, services.updateSlot);
router.delete('/slots/:id', adminOnly, services.removeSlot);

router.get('/events', events.list);
router.post('/events', adminOnly, events.create);
router.put('/events/:id', adminOnly, events.update);
router.delete('/events/:id', adminOnly, events.remove);

router.post('/bookings', protect, authorize('customer'), writeLimit, bookings.create);
router.get('/bookings/mine', protect, bookings.mine);
router.get('/bookings/:id', protect, bookings.one);
router.patch('/bookings/:id/cancel', protect, writeLimit, bookings.cancel);

router.get('/admin/analytics', adminOnly, admin.analytics);
router.get('/admin/bookings', adminOnly, bookings.all);
router.get('/admin/waiting-list', adminOnly, bookings.waiting);
router.get('/admin/messages', adminOnly, admin.messages);
router.post('/contact', limit(5, 'Too many messages. Try again later'), admin.contact);

module.exports = router;
