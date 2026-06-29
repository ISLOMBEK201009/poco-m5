const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  productName: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true },
  total: { type: Number, required: true },
});

const orderSchema = new mongoose.Schema({
  orderId: {
    type: String,
    unique: true,
    default: () => 'ORD-' + uuidv4().split('-')[0].toUpperCase(),
  },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  telegramId: { type: Number, required: true, index: true },
  items: [orderItemSchema],
  totalAmount: { type: Number, required: true },
  fullName: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  status: {
    type: String,
    enum: ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending',
  },
  payment: {
    status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    method: { type: String },
    transactionId: { type: String, unique: true, sparse: true },
    telegramPaymentChargeId: { type: String },
    providerPaymentChargeId: { type: String },
    paidAt: { type: Date },
    amount: { type: Number },
  },
  adminNote: { type: String },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

orderSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

orderSchema.methods.getStatusEmoji = function () {
  const map = {
    pending: '⏳',
    paid: '✅',
    processing: '🔄',
    shipped: '🚚',
    delivered: '📦',
    cancelled: '❌',
  };
  return map[this.status] || '❓';
};

orderSchema.methods.getStatusLabel = function () {
  const map = {
    pending: 'Kutilmoqda',
    paid: 'To\'langan',
    processing: 'Tayyorlanmoqda',
    shipped: 'Yetkazilmoqda',
    delivered: 'Yetkazildi',
    cancelled: 'Bekor qilindi',
  };
  return map[this.status] || 'Noma\'lum';
};

orderSchema.methods.formatTotal = function () {
  return new Intl.NumberFormat('uz-UZ').format(this.totalAmount) + ' so\'m';
};

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ 'payment.status': 1 });

module.exports = mongoose.model('Order', orderSchema);
