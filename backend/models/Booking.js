const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['appointment', 'ticket'], required: true },
    resourceId: { type: mongoose.Schema.Types.ObjectId, required: true }, // slot or event id
    title: { type: String, required: true }, // copied so history stays readable
    startsAt: { type: Date, required: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['confirmed', 'waitlisted', 'cancelled'], required: true },
    active: { type: Boolean, default: true }, // false once cancelled
    sequence: { type: Number, required: true }, // server-recorded FCFS order
    confirmedAt: Date,
    cancelledAt: Date,
    cancelReason: String,
  },
  { timestamps: true }
);
// The database itself refuses a second active booking by the same user
bookingSchema.index({ user: 1, resourceId: 1 }, { unique: true, partialFilterExpression: { active: true } });
bookingSchema.index({ resourceId: 1, status: 1, sequence: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
