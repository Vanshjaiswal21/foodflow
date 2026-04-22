const mongoose = require('mongoose');

const menuItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Item name is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  category: {
    type: String,
    required: true,
    enum: ['Starters', 'Main Course', 'Burgers', 'Pizza', 'Biryani', 'Chinese', 'Desserts', 'Beverages', 'Thali', 'Rolls'],
    default: 'Main Course'
  },
  image: {
    type: String,
    default: ''
  },
  isVeg: {
    type: Boolean,
    default: false
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 4.0
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  preparationTime: {
    type: String,
    default: '20-30 min'
  },
  isBestseller: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

menuItemSchema.index({ category: 1 });
menuItemSchema.index({ isAvailable: 1 });

module.exports = mongoose.model('MenuItem', menuItemSchema);
