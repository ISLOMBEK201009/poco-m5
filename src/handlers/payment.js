const Order = require('../models/Order');
const User = require('../models/User');
const config = require('../config');
const { mainMenu } = require('../utils/keyboards');
const { formatPrice, formatOrderSummary } = require('../utils/helpers');
const { notifyAdminPayment } = require('../utils/notify');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

const sendInvoice = async (ctx) => {
  const orderId = ctx.callbackQuery.data.replace('pay_', '');
  const order = await Order.findById(orderId).populate('items.product');

  if (!order || order.telegramId !== ctx.from.id) {
    return ctx.answerCbQuery('❌ Buyurtma topilmadi', { show_alert: true });
  }

  if (order.payment.status === 'paid') {
    return ctx.answerCbQuery('✅ Bu buyurtma allaqachon to\'langan', { show_alert: true });
  }

  if (order.status === 'cancelled') {
    return ctx.answerCbQuery('❌ Bu buyurtma bekor qilingan', { show_alert: true });
  }

  await ctx.answerCbQuery();

  // Build invoice prices list (each item)
  const prices = order.items.map((item) => ({
    label: `${item.productName} x${item.quantity}`,
    amount: Math.round(item.total * 100), // in tiyin (smallest unit)
  }));

  // Add delivery fee if needed
  // prices.push({ label: 'Yetkazib berish', amount: 2000000 }); // 20,000 so'm

  const transactionId = 'TXN-' + uuidv4().split('-')[0].toUpperCase();

  try {
    await ctx.replyWithInvoice({
      title: `Buyurtma #${order.orderId}`,
      description:
        `Mijoz: ${order.fullName}\n` +
        `Manzil: ${order.address}\n` +
        `Mahsulotlar: ${order.items.length} ta\n` +
        `Jami: ${formatPrice(order.totalAmount)}`,
      payload: JSON.stringify({
        orderId: order._id.toString(),
        transactionId,
      }),
      provider_token: config.payment.providerToken,
      currency: 'UZS',
      prices,
      start_parameter: `order_${order.orderId}`,
      photo_url: 'https://i.imgur.com/4HCElqX.png', // Shop logo
      photo_width: 800,
      photo_height: 450,
      need_name: false,
      need_phone_number: false,
      need_email: false,
      need_shipping_address: false,
      is_flexible: false,
    });

    // Save transaction ID to order
    order.payment.transactionId = transactionId;
    await order.save();
  } catch (error) {
    logger.error('Invoice send error:', error);
    await ctx.reply(
      '❌ To\'lov tizimida xatolik yuz berdi. Iltimos, qayta urinib ko\'ring yoki biz bilan bog\'laning: ' +
        config.shop.phone
    );
  }
};

// Pre-checkout query handler (Telegram calls this before payment)
const preCheckoutHandler = async (ctx) => {
  const query = ctx.preCheckoutQuery;

  try {
    const payload = JSON.parse(query.payload);
    const order = await Order.findById(payload.orderId);

    if (!order || order.status === 'cancelled') {
      return ctx.answerPreCheckoutQuery(false, 'Buyurtma topilmadi yoki bekor qilingan');
    }

    if (order.payment.status === 'paid') {
      return ctx.answerPreCheckoutQuery(false, 'Bu buyurtma allaqachon to\'langan');
    }

    // Approve payment
    await ctx.answerPreCheckoutQuery(true);
  } catch (error) {
    logger.error('Pre-checkout error:', error);
    await ctx.answerPreCheckoutQuery(false, 'Xatolik yuz berdi');
  }
};

// Successful payment handler
const successfulPaymentHandler = async (ctx) => {
  const payment = ctx.message.successful_payment;

  try {
    const payload = JSON.parse(payment.invoice_payload);
    const order = await Order.findById(payload.orderId);

    if (!order) {
      logger.error('Order not found after payment:', payload.orderId);
      return ctx.reply('⚠️ To\'lov qabul qilindi, lekin buyurtma topilmadi. Iltimos, biz bilan bog\'laning.');
    }

    // Update order payment status
    order.payment.status = 'paid';
    order.payment.telegramPaymentChargeId = payment.telegram_payment_charge_id;
    order.payment.providerPaymentChargeId = payment.provider_payment_charge_id;
    order.payment.method = payment.invoice_payload.includes('UZS') ? 'UzCard/Humo/Visa/MC' : 'Card';
    order.payment.paidAt = new Date();
    order.payment.amount = payment.total_amount / 100;
    order.status = 'paid';

    await order.save();

    // Update user statistics
    await User.findByIdAndUpdate(order.user, {
      $inc: { totalOrders: 1, totalSpent: order.totalAmount },
    });

    await ctx.replyWithHTML(
      `🎉 <b>To'lov muvaffaqiyatli amalga oshirildi!</b>\n\n` +
      `📋 Buyurtma: <b>#${order.orderId}</b>\n` +
      `💰 To'langan summa: <b>${formatPrice(order.totalAmount)}</b>\n` +
      `🔖 Tranzaksiya ID: <code>${payload.transactionId}</code>\n` +
      `📅 Sana: ${new Date().toLocaleString('uz-UZ')}\n\n` +
      `✅ Buyurtmangiz qabul qilindi va tez orada yetkazib beriladi!\n` +
      `📦 Buyurtma holatini /orders buyrug'i orqali kuzatib boring.`,
      mainMenu()
    );

    // Notify admins
    await notifyAdminPayment(ctx, order, payload.transactionId).catch((e) =>
      logger.warn('Admin payment notify failed:', e.message)
    );
  } catch (error) {
    logger.error('Successful payment handler error:', error);
    await ctx.reply(
      '✅ To\'lov qabul qilindi. Biz siz bilan tez orada bog\'lanamiz.\n' +
        'Muammo bo\'lsa: ' + config.shop.phone
    );
  }
};

// Failed / cancelled payment
const failedPaymentHandler = async (ctx, orderId) => {
  await ctx.replyWithHTML(
    `❌ <b>To'lov amalga oshmadi</b>\n\n` +
    `Sabab: Karta ma'lumotlari noto'g'ri yoki mablag' yetarli emas.\n\n` +
    `🔄 Qayta urinib ko'ring yoki boshqa karta ishlating.\n` +
    `☎️ Muammo bo\'lsa: ${config.shop.phone}`,
    mainMenu()
  );
};

module.exports = {
  sendInvoice,
  preCheckoutHandler,
  successfulPaymentHandler,
  failedPaymentHandler,
};
