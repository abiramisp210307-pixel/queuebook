const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 1500 },
    category: { type: String, required: true, trim: true, maxlength: 50 },
    venue: { type: String, required: true, trim: true, maxlength: 150 },
    startsAt: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    capacity: { type: Number, required: true, min: 1, max: 100000 }, // total tickets
    bookedCount: { type: Number, default: 0, min: 0 },
    waitingCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    nextSequence: { type: Number, default: 0 },
    lockToken: { type: String, default: null },
    lockedUntil: { type: Date, default: null },
  },
  { timestamps: true }
);
eventSchema.index({ isActive: 1, startsAt: 1 });

module.exports = mongoose.model('Event', eventSchema);
