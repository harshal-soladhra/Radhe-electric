const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  category: {
    type: String,
    required: true,
    trim: true,
  },
  brand: {
    type: String,
    default: '',
  },
  sku: {
    type: String,
    default: '',
    index: true,
  },
  sellingPrice: {
    type: Number,
    required: true,
    default: 0,
  },
  purchasePrice: {
    type: Number,
    required: true,
    default: 0,
  },
  gstPercent: {
    type: Number,
    default: 18,
  },
  currentStock: {
    type: Number,
    required: true,
    default: 0,
  },
  minStock: {
    type: Number,
    default: 5,
  },
  supplierName: {
    type: String,
    default: '',
  },
  location: {
    type: String,
    default: '', // shop location shelf
  },
  barcode: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Product', ProductSchema);
