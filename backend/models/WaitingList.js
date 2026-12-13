const mongoose = require('mongoose');

const waitingSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resourceId: { type: mongoose.Schema.Types.ObjectId, required: true },
    type: { type: String, enum: ['appointment', 'ticket'], required: true },
    quantity: { type: Number, required: true, min: 1 },
    sequence: { type: Number, required: true },
    status: { type: String, enum: ['waiting', 'promoted', 'removed'], default: 'waiting' },
    promotedAt: Date,
  },
  { timestamps: true }
);
waitingSchema.index({ resourceId: 1, status: 1, sequence: 1 });

module.exports = mongoose.model('WaitingList', waitingSchema);
