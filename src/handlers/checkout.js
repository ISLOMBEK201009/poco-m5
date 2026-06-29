const Order = require('../models/Order');
const Product = require('../models/Product');
const { cancelButton, contactButton, confirmOrderButton, paymentInlineButton, mainMenu } = require('../utils/keyboards');
const { formatCartSummary, formatOrderSummary, formatPrice } = require('../utils/helpers');
const { notifyAdmin } = require('../utils/notify');
const logger = require('../utils/logger');

// In-memory checkout state
const checkoutState = new Map();

const STEPS = {
  IDLE: 'idle',
  FULLNAME: 'awaiting_fullname',
  PHONE: 'awaiting_phone',
  ADDRESS: 'awaiting_address',
  CONFIRM: 'awaiting_confirm',
};

const getState = (userId) => checkoutState.get(userId) || { step: STEPS.IDLE };
const setState = (userId, state) => checkoutState.set(userId, state);
const clearState = (userId) => checkoutState.delete(userId);

const startCheckout = async (ctx) => {
  const user = ctx.user;
  await user.populate('cart.product');

  if (!user.cart || user.cart.length === 0) {
    await ctx.answerCbQuery('🛒 Savat bo\'sh!', { show_alert: true });
    return;
  }

  await ctx.answerCbQuery();

  setState(ctx.from.id, { step: STEPS.FULLNAME, data: {} });

  await ctx.replyWithHTML(
    `📝 <b>Buyurtma rasmiylashtiramiz</b>\n\n` +
    `1️⃣ Ism-Familiyangizni kiriting:\n<i>(Masalan: Alisher Karimov)</i>`,
    cancelButton()
  );
};

const handleCheckoutInput = async (ctx) => {
  const userId = ctx.from.id;
  const state = getState(userId);
  const text = ctx.message?.text?.trim();

  if (!text || state.step === STEPS.IDLE) return false;

  if (text === '❌ Bekor qilish') {
    clearState(userId);
    await ctx.reply('❌ Buyurtma bekor qilindi.', mainMenu());
    return true;
  }

  if (state.step === STEPS.FULLNAME) {
    if (text.length < 3 || text.length > 60) {
      await ctx.reply('⚠️ Ism-Familiya 3-60 ta harf bo\'lishi kerak. Qayta kiriting:');
      return true;
    }
    state.data.fullName = text;
    state.step = STEPS.PHONE;
    setState(userId, state);

    await ctx.replyWithHTML(
      `✅ Qabul qilindi!\n\n2️⃣ Telefon raqamingizni kiriting:\n<i>(Masalan: +998901234567)</i>`,
      contactButton()
    );
    return true;
  }

  if (state.step === STEPS.PHONE) {
    let phone = text;

    // Handle contact sharing
    if (ctx.message?.contact) {
      phone = ctx.message.contact.phone_number;
    }

    const phoneRegex = /^(\+998|998|0)?[0-9]{9}$/;
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    if (!phoneRegex.test(cleanPhone)) {
      await ctx.reply('⚠️ Noto\'g\'ri format. Masalan: +998901234567');
      return true;
    }

    const formatted = cleanPhone.startsWith('+') ? cleanPhone : `+998${cleanPhone.slice(-9)}`;
    state.data.phone = formatted;
    state.step = STEPS.ADDRESS;
    setState(userId, state);

    await ctx.replyWithHTML(
      `✅ Qabul qilindi!\n\n3️⃣ Yetkazib berish manzilini kiriting:\n<i>(Masalan: Toshkent, Yunusobod, 5-uy, 12-xonadon)</i>`,
      cancelButton()
    );
    return true;
  }

  if (state.step === STEPS.ADDRESS) {
    if (text.length < 5) {
      await ctx.reply('⚠️ Manzil kamida 5 ta harf bo\'lishi kerak.');
      return true;
    }
    state.data.address = text;
    state.step = STEPS.CONFIRM;
    setState(userId, state);

    const user = ctx.user;
    await user.populate('cart.product');
    const cartSummary = formatCartSummary(user);
    const total = user.getCartTotal();

    await ctx.replyWithHTML(
      `${cartSummary}\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `👤 <b>F.I.Sh:</b> ${state.data.fullName}\n` +
      `📱 <b>Telefon:</b> ${state.data.phone}\n` +
      `📍 <b>Manzil:</b> ${state.data.address}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `💰 <b>To'lov summasi: ${formatPrice(total)}</b>\n\n` +
      `✅ Ma'lumotlar to'g'rimi? Tasdiqlash uchun bosing:`,
      confirmOrderButton()
    );
    return true;
  }

  return false;
};

// Handle contact button
const handleContactShared = async (ctx) => {
  const userId = ctx.from.id;
  const state = getState(userId);
  if (state.step !== STEPS.PHONE) return;

  const phone = ctx.message.contact.phone_number;
  const formatted = phone.startsWith('+') ? phone : `+${phone}`;

  state.data.phone = formatted;
  state.step = STEPS.ADDRESS;
  setState(userId, state);

  await ctx.replyWithHTML(
    `✅ Telefon raqam qabul qilindi: <b>${formatted}</b>\n\n3️⃣ Yetkazib berish manzilini kiriting:`,
    cancelButton()
  );
};

const confirmOrder = async (ctx) => {
  await ctx.answerCbQuery();
  const userId = ctx.from.id;
  const state = getState(userId);

  if (state.step !== STEPS.CONFIRM) {
    return ctx.reply('❌ Buyurtma jarayoni topilmadi. /start dan boshlang.');
  }

  const user = ctx.user;
  await user.populate('cart.product');

  if (!user.cart.length) {
    clearState(userId);
    return ctx.reply('❌ Savat bo\'sh.', mainMenu());
  }

  const items = user.cart.map((item) => ({
    product: item.product?._id,
    productName: item.product?.name || 'Mahsulot',
    quantity: item.quantity,
    price: item.price,
    total: item.price * item.quantity,
  }));

  const totalAmount = items.reduce((s, i) => s + i.total, 0);

  const order = await Order.create({
    user: user._id,
    telegramId: userId,
    items,
    totalAmount,
    fullName: state.data.fullName,
    phone: state.data.phone,
    address: state.data.address,
  });

  // Clear cart
  user.cart = [];
  await user.save();
  clearState(userId);

  try {
    await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
  } catch (e) {}

  await ctx.replyWithHTML(
    `🎉 <b>Buyurtmangiz qabul qilindi!</b>\n\n` +
    `📋 Buyurtma raqami: <b>#${order.orderId}</b>\n` +
    `💰 To'lov summasi: <b>${formatPrice(totalAmount)}</b>\n\n` +
    `💳 To'lovni amalga oshirish uchun quyidagi tugmani bosing:`,
    paymentInlineButton(order._id)
  );

  // Notify admins
  await notifyAdmin(ctx, order).catch((e) => logger.warn('Admin notify failed:', e.message));
};

const editOrder = async (ctx) => {
  await ctx.answerCbQuery();
  const userId = ctx.from.id;
  const state = getState(userId);

  if (state.step !== STEPS.CONFIRM) return;

  state.step = STEPS.FULLNAME;
  state.data = {};
  setState(userId, state);

  await ctx.replyWithHTML(
    '✏️ Ma\'lumotlarni qayta kiriting.\n\n1️⃣ Ism-Familiyangizni kiriting:',
    cancelButton()
  );
};

const cancelCheckout = async (ctx) => {
  await ctx.answerCbQuery();
  clearState(ctx.from.id);
  await ctx.reply('❌ Buyurtma bekor qilindi.', mainMenu());
};

const myOrdersHandler = async (ctx) => {
  const orders = await Order.find({ telegramId: ctx.from.id })
    .sort({ createdAt: -1 })
    .limit(10);

  if (!orders.length) {
    return ctx.replyWithHTML('📭 Sizda hali buyurtmalar yo\'q.', mainMenu());
  }

  let text = '📦 <b>Mening buyurtmalarim:</b>\n\n';
  for (const order of orders) {
    text +=
      `${order.getStatusEmoji()} <b>#${order.orderId}</b>\n` +
      `💰 ${formatPrice(order.totalAmount)} | 📅 ${new Date(order.createdAt).toLocaleDateString('uz-UZ')}\n` +
      `Holat: ${order.getStatusLabel()}\n\n`;
  }

  await ctx.replyWithHTML(text);
};

const cancelOrder = async (ctx) => {
  const orderId = ctx.callbackQuery.data.replace('cancel_order_', '');
  const order = await Order.findById(orderId);

  if (!order || order.telegramId !== ctx.from.id) {
    return ctx.answerCbQuery('❌ Buyurtma topilmadi');
  }

  if (order.status !== 'pending') {
    return ctx.answerCbQuery('❌ Bu buyurtmani bekor qilib bo\'lmaydi');
  }

  order.status = 'cancelled';
  await order.save();

  await ctx.answerCbQuery('✅ Buyurtma bekor qilindi');
  try {
    await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
  } catch (e) {}

  await ctx.replyWithHTML(`❌ Buyurtma <b>#${order.orderId}</b> bekor qilindi.`, mainMenu());
};

module.exports = {
  startCheckout,
  handleCheckoutInput,
  handleContactShared,
  confirmOrder,
  editOrder,
  cancelCheckout,
  myOrdersHandler,
  cancelOrder,
  getState,
  STEPS,
};
