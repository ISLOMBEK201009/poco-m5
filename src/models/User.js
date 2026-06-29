const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  telegramId: { type: Number, required: true, unique: true, index: true },
  username: { type: String },
  firstName: { type: String },
  lastName: { type: String },
  phone: { type: String },
  fullName: { type: String },
  address: { type: String },
  isBlocked: { type: Boolean, default: false },
  totalOrders: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  cart: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      quantity: { type: Number, default: 1 },
      price: { type: Number },
    },
  ],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

userSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

userSchema.methods.getFullName = function () {
  if (this.fullName) return this.fullName;
  return [this.firstName, this.lastName].filter(Boolean).join(' ') || 'Foydalanuvchi';
};

userSchema.methods.getCartTotal = function () {
  return this.cart.reduce((total, item) => total + item.price * item.quantity, 0);
};

userSchema.methods.getCartItemCount = function () {
  return this.cart.reduce((count, item) => count + item.quantity, 0);
};

module.exports = mongoose.model('User', userSchema);
