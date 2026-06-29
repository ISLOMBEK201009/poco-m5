const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, default: null },
  imageUrl: { type: String },
  fileId: { type: String }, // Telegram file_id for cached image
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  stock: { type: Number, default: -1 }, // -1 = unlimited
  isActive: { type: Boolean, default: true },
  soldCount: { type: Number, default: 0 },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

productSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

productSchema.methods.getEffectivePrice = function () {
  return this.discountPrice && this.discountPrice < this.price
    ? this.discountPrice
    : this.price;
};

productSchema.methods.isInStock = function () {
  return this.stock === -1 || this.stock > 0;
};

productSchema.methods.formatPrice = function () {
  const price = this.getEffectivePrice();
  return new Intl.NumberFormat('uz-UZ').format(price) + ' so\'m';
};

productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ isActive: 1, soldCount: -1 });

module.exports = mongoose.model('Product', productSchema);
