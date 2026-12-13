const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    startsAt: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1, max: 1000 },
    bookedCount: { type: Number, default: 0, min: 0 },
    waitingCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    // Used by the queue engine (services/queue.js)
    nextSequence: { type: Number, default: 0 },
    lockToken: { type: String, default: null },
    lockedUntil: { type: Date, default: null },
  },
  { timestamps: true }
);
slotSchema.index({ service: 1, startsAt: 1 }, { unique: true });

module.exports = mongoose.model('AppointmentSlot', slotSchema);
