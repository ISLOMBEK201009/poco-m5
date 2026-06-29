const config = require('../config');
const { formatOrderSummary, formatPrice } = require('./helpers');
const { orderActionButtons } = require('./keyboards');

let botInstance = null;

const setBot = (bot) => {
  botInstance = bot;
};

const notifyAdmin = async (ctx, order) => {
  if (!botInstance) return;

  const text =
    `🔔 <b>Yangi buyurtma!</b>\n\n` +
    `📋 #${order.orderId}\n` +
    `👤 ${order.fullName}\n` +
    `📱 ${order.phone}\n` +
    `📍 ${order.address}\n` +
    `💰 ${formatPrice(order.totalAmount)}\n` +
    `⏳ To'lov kutilmoqda`;

  const actionBtns = orderActionButtons(order._id, 'pending');

  for (const adminId of config.bot.adminIds) {
    try {
      await botInstance.telegram.sendMessage(adminId, text, {
        parse_mode: 'HTML',
        ...(actionBtns || {}),
      });
    } catch (e) {
      // Admin might have blocked the bot
    }
  }
};

const notifyAdminPayment = async (ctx, order, transactionId) => {
  if (!botInstance) return;

  const text =
    `✅ <b>To'lov qabul qilindi!</b>\n\n` +
    `📋 #${order.orderId}\n` +
    `👤 ${order.fullName}\n` +
    `💰 ${formatPrice(order.totalAmount)}\n` +
    `🔖 TXN: <code>${transactionId}</code>\n` +
    `📅 ${new Date().toLocaleString('uz-UZ')}`;

  const actionBtns = orderActionButtons(order._id, 'paid');

  for (const adminId of config.bot.adminIds) {
    try {
      await botInstance.telegram.sendMessage(adminId, text, {
        parse_mode: 'HTML',
        ...(actionBtns || {}),
      });
    } catch (e) {}
  }
};

module.exports = { setBot, notifyAdmin, notifyAdminPayment };
