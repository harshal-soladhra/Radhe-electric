const mongoose = require('mongoose');

const BillItemSchema = new mongoose.Schema({
  itemType: {
    type: String,
    enum: ['product', 'repair'],
    default: 'product',
  },
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    required: false,
  },
  name: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    default: 1,
  },
  rate: {
    type: Number,
    required: true,
  },
  gstPercent: {
    type: Number,
    default: 0,
  },
  gstAmount: {
    type: Number,
    default: 0,
  },
  discount: {
    type: Number, // Flat discount on this item
    default: 0,
  },
  total: {
    type: Number,
    required: true,
  },
});

const PaymentLogSchema = new mongoose.Schema({
  date: {
    type: Date,
    default: Date.now,
  },
  amount: {
    type: Number,
    required: true,
  },
  paymentMode: {
    type: String,
    enum: ['Cash', 'UPI', 'Card', 'Credit'],
    required: true,
  },
  receivedBy: {
    type: String,
    default: 'Admin',
  },
  remarks: {
    type: String,
    default: '',
  },
});

const BillSchema = new mongoose.Schema({
  billNumber: {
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
  items: [BillItemSchema],
  subTotal: {
    type: Number,
    required: true,
    default: 0,
  },
  gstTotal: {
    type: Number,
    required: true,
    default: 0,
  },
  discountTotal: {
    type: Number,
    required: true,
    default: 0,
  },
  grandTotal: {
    type: Number,
    required: true,
    default: 0,
  },
  paymentMethod: {
    type: String,
    enum: ['Cash', 'UPI', 'Card', 'Credit'],
    default: 'Cash',
  },
  paymentStatus: {
    type: String,
    enum: ['Paid', 'Pending', 'Partial'],
    default: 'Paid',
  },
  paidAmount: {
    type: Number,
    default: 0,
  },
  remainingAmount: {
    type: Number,
    default: 0,
  },
  paymentsLog: [PaymentLogSchema],
}, {
  timestamps: true,
});

module.exports = mongoose.model('Bill', BillSchema);
