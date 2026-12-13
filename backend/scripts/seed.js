// Creates the admin account and some sample data. Safe to run more than once.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDB = require('../config/db');
const User = require('../models/User');
const Service = require('../models/Service');
const Event = require('../models/Event');
const AppointmentSlot = require('../models/AppointmentSlot');

const at = (days, hour) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function seed() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in backend/.env');
  await connectDB(process.env.MONGO_URI);
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // build indexes

  if (!(await User.findOne({ email: ADMIN_EMAIL.toLowerCase() }))) {
    await User.create({ name: 'Administrator', email: ADMIN_EMAIL, password: await bcrypt.hash(ADMIN_PASSWORD, 12), role: 'admin' });
    console.log('Admin created:', ADMIN_EMAIL);
  }

  if (!(await Service.countDocuments())) {
    const services = await Service.create([
      { name: 'General Health Check-up', category: 'Health', duration: 30, price: 500, description: 'A routine consultation with a general physician.' },
      { name: 'Haircut and Styling', category: 'Salon', duration: 45, price: 350, description: 'Wash, cut and style by an experienced stylist.' },
      { name: 'Career Counselling', category: 'Consulting', duration: 60, price: 800, description: 'One-to-one guidance on courses, resumes and interviews.' },
    ]);
    const slots = [];
    for (const service of services) for (let day = 1; day <= 7; day += 1) for (const hour of [10, 12, 15]) slots.push({ service: service._id, startsAt: at(day, hour), capacity: 2 });
    await AppointmentSlot.create(slots);
    console.log('Sample services and slots created');
  }

  if (!(await Event.countDocuments())) {
    await Event.create([
      { title: 'City Music Night', category: 'Music', venue: 'Town Hall', startsAt: at(10, 19), price: 299, capacity: 100, description: 'An evening of live bands and local singers.' },
      { title: 'Web Development Workshop', category: 'Workshop', venue: 'Innovation Lab', startsAt: at(14, 10), price: 199, capacity: 30, description: 'Hands-on React and Node.js for beginners.' },
      { title: 'Stand-up Comedy Evening', category: 'Comedy', venue: 'Black Box Theatre', startsAt: at(21, 18), price: 249, capacity: 3, description: 'Small room, three seats: try the waiting list with this one.' },
    ]);
    console.log('Sample events created');
  }
}

seed()
  .then(() => mongoose.disconnect())
  .catch((err) => { console.error('Seed failed:', err.message); process.exit(1); });
