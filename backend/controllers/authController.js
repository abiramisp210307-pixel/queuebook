const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { HttpError, asyncHandler, requireStrings } = require('../utils/http');

const sign = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
// Only these fields ever leave the server (never the password)
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role });

function checkPassword(password) {
  if (password.length < 8 || password.length > 72) throw new HttpError(400, 'Password must be 8 to 72 characters');
}

exports.register = asyncHandler(async (req, res) => {
  requireStrings(req.body, ['name', 'email', 'password']);
  const { name, email, password, phone } = req.body;
  checkPassword(password);
  if (await User.findOne({ email: email.toLowerCase().trim() })) throw new HttpError(409, 'This email is already registered');
  // 12 = bcrypt "cost": higher is slower to guess
  const user = await User.create({ name, email, phone: String(phone || ''), password: await bcrypt.hash(password, 12) });
  // role is never read from the request, so nobody can register as admin
  res.status(201).json({ token: sign(user), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  requireStrings(req.body, ['email', 'password']);
  const user = await User.findOne({ email: req.body.email.toLowerCase().trim() }).select('+password');
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    throw new HttpError(401, 'Wrong email or password');
  }
  res.json({ token: sign(user), user: publicUser(user) });
});

exports.me = (req, res) => res.json({ user: publicUser(req.user) });

exports.updateProfile = asyncHandler(async (req, res) => {
  requireStrings(req.body, ['name']);
  const changes = { name: req.body.name.trim().slice(0, 80), phone: String(req.body.phone || '').slice(0, 20) };
  if (req.body.password) {
    requireStrings(req.body, ['password', 'currentPassword']);
    checkPassword(req.body.password);
    const current = await User.findById(req.user._id).select('+password');
    if (!(await bcrypt.compare(req.body.currentPassword, current.password))) throw new HttpError(400, 'Current password is wrong');
    changes.password = await bcrypt.hash(req.body.password, 12);
  }
  const user = await User.findByIdAndUpdate(req.user._id, { $set: changes }, { returnDocument: 'after', runValidators: true });
  res.json({ user: publicUser(user) });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(200);
  res.json(users.map(publicUser));
});
