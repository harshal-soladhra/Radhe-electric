const mongoose = require('mongoose');

const RepairSchema = new mongoose.Schema({
  jobId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true,
  },
  customerName: {
    type: String,
    required: true,
  },
  customerPhone: {
    type: String,
    required: true,
  },
  itemName: {
    type: String,
    required: true, // Motor, Fan, Pump, Mixer, Iron, Cooler etc.
  },
  problem: {
    type: String,
    required: true,
  },
  estimatedCost: {
    type: Number,
    default: 0,
  },
  advancePaid: {
    type: Number,
    default: 0,
  },
  remainingAmount: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['Received', 'Checking', 'Repairing', 'Waiting Parts', 'Completed', 'Delivered', 'Cancelled'],
    default: 'Received',
  },
  receivedDate: {
    type: Date,
    default: Date.now,
  },
  expectedDelivery: {
    type: Date,
  },
  technicianNotes: {
    type: String,
    default: '',
  },
  billing: {
    partsCost: { type: Number, default: 0 },
    laborCost: { type: Number, default: 0 },
    gstPercent: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Repair', RepairSchema);
