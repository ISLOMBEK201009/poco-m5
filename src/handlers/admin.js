const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const User = require('../models/User');
const { adminMenu, orderActionButtons } = require('../utils/keyboards');
const { formatPrice, formatDate, formatOrderSummary } = require('../utils/helpers');
const { Markup } = require('telegraf');
const logger = require('../utils/logger');

const adminState = new Map();
const getAdminState = (userId) => adminState.get(userId) || { step: 'idle' };
const setAdminState = (userId, state) => adminState.set(userId, state);
const clearAdminState = (userId) => adminState.delete(userId);

// ── Products list ─────────────────────────────────────────────
const listProducts = async (ctx) => {
  const products = await Product.find().populate('category').sort({ createdAt: -1 }).limit(20);
  if (!products.length) return ctx.replyWithHTML('📭 Mahsulotlar mavjud emas.', adminMenu());
  let text = '📋 <b>Mahsulotlar ro\'yxati:</b>\n\n';
  for (const p of products) {
    text += `${p.isActive ? '✅' : '❌'} <b>${p.name}</b>\n💰 ${formatPrice(p.price)} | 📦 ${p.category?.name || '—'}\n\n`;
  }
  const buttons = products.map((p) => [Markup.button.callback(`🔍 ${p.name.slice(0, 25)}`, `admin_view_product_${p._id}`)]);
  buttons.push([Markup.button.callback('➕ Yangi mahsulot', 'admin_add_product')]);
  await ctx.replyWithHTML(text, Markup.inlineKeyboard(buttons));
};

// ── Add Category ──────────────────────────────────────────────
const addCategoryHandler = async (ctx) => {
  setAdminState(ctx.from.id, { step: 'add_category_emoji', data: {} });
  await ctx.reply('➕ <b>Yangi kategoriya</b>\n\n1️⃣ Emoji kiriting:\n<i>(Masalan: 👗 yoki 📱)</i>', { parse_mode: 'HTML' });
};

// ── Categories list ───────────────────────────────────────────
const listCategoriesHandler = async (ctx) => {
  const categories = await Category.find().sort({ order: 1 });
  if (!categories.length) return ctx.reply('📭 Kategoriyalar mavjud emas.');
  const buttons = categories.map((c) => [Markup.button.callback(`${c.emoji} ${c.name}`, `admin_view_category_${c._id}`)]);
  buttons.push([Markup.button.callback('➕ Kategoriya qo\'shish', 'admin_add_category_btn')]);
  await ctx.replyWithHTML('📋 <b>Kategoriyalar:</b>', Markup.inlineKeyboard(buttons));
};

// ── Add product ───────────────────────────────────────────────
const startAddProduct = async (ctx) => {
  if (ctx.callbackQuery) await ctx.answerCbQuery();
  const categories = await Category.find({ isActive: true });
  if (!categories.length) {
    const msg = '⚠️ Avval kategoriya qo\'shing. /add_category buyrug\'i bilan.';
    return ctx.callbackQuery ? ctx.editMessageText(msg) : ctx.reply(msg);
  }
  setAdminState(ctx.from.id, { step: 'add_product_category', data: {}, categories });
  const buttons = categories.map((c) => [Markup.button.callback(`${c.emoji} ${c.name}`, `admin_select_cat_${c._id}`)]);
  buttons.push([Markup.button.callback('❌ Bekor qilish', 'admin_cancel')]);
  const msg = '➕ <b>Yangi mahsulot qo\'shish</b>\n\n1️⃣ Kategoriyani tanlang:';
  if (ctx.callbackQuery) {
    await ctx.editMessageText(msg, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
  } else {
    await ctx.replyWithHTML(msg, Markup.inlineKeyboard(buttons));
  }
};

// ── All callbacks ─────────────────────────────────────────────
const handleAdminCallbacks = async (ctx) => {
  const data = ctx.callbackQuery.data;
  const userId = ctx.from.id;
  const state = getAdminState(userId);

  // Cancel
  if (data === 'admin_cancel') {
    clearAdminState(userId);
    await ctx.answerCbQuery('Bekor qilindi');
    try { await ctx.editMessageText('❌ Amal bekor qilindi.'); } catch(e) {}
    return;
  }

  // Add product button
  if (data === 'admin_add_product') return startAddProduct(ctx);

  // Products list
  if (data === 'admin_products_list') { await ctx.answerCbQuery(); return listProducts(ctx); }

  // Add category button
  if (data === 'admin_add_category_btn') {
    await ctx.answerCbQuery();
    setAdminState(userId, { step: 'add_category_emoji', data: {} });
    await ctx.reply('➕ <b>Yangi kategoriya</b>\n\n1️⃣ Emoji kiriting:', { parse_mode: 'HTML' });
    return;
  }

  // Categories list
  if (data === 'admin_categories_list') {
    await ctx.answerCbQuery();
    const categories = await Category.find().sort({ order: 1 });
    if (!categories.length) { await ctx.editMessageText('📭 Kategoriyalar mavjud emas.'); return; }
    const buttons = categories.map((c) => [Markup.button.callback(`${c.emoji} ${c.name}`, `admin_view_category_${c._id}`)]);
    buttons.push([Markup.button.callback('➕ Qo\'shish', 'admin_add_category_btn')]);
    await ctx.editMessageText('📋 Kategoriyalar:', Markup.inlineKeyboard(buttons));
    return;
  }

  // View category
  if (data.startsWith('admin_view_category_')) {
    const catId = data.replace('admin_view_category_', '');
    await ctx.answerCbQuery();
    const cat = await Category.findById(catId);
    if (!cat) return;
    const productCount = await Product.countDocuments({ category: catId });
    await ctx.editMessageText(
      `${cat.emoji} <b>${cat.name}</b>\n\n📦 Mahsulotlar: ${productCount} ta`,
      {
        parse_mode: 'HTML',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('🗑 O\'chirish', `admin_delete_category_${catId}`)],
          [Markup.button.callback('🔙 Orqaga', 'admin_categories_list')],
        ]),
      }
    );
    return;
  }

  // Delete category
  if (data.startsWith('admin_delete_category_')) {
    const catId = data.replace('admin_delete_category_', '');
    await ctx.answerCbQuery();
    await Category.findByIdAndDelete(catId);
    await ctx.editMessageText('🗑 Kategoriya o\'chirildi.', {
      ...Markup.inlineKeyboard([[Markup.button.callback('🔙 Kategoriyalar', 'admin_categories_list')]]),
    });
    return;
  }

  // Select category for product
  if (data.startsWith('admin_select_cat_') && state.step === 'add_product_category') {
    state.data.category = data.replace('admin_select_cat_', '');
    state.step = 'add_product_name';
    setAdminState(userId, state);
    await ctx.answerCbQuery();
    await ctx.editMessageText('2️⃣ Mahsulot nomini kiriting:', Markup.inlineKeyboard([[Markup.button.callback('❌ Bekor qilish', 'admin_cancel')]]));
    return;
  }

  // View product
  if (data.startsWith('admin_view_product_')) {
    const productId = data.replace('admin_view_product_', '');
    await ctx.answerCbQuery();
    const product = await Product.findById(productId).populate('category');
    if (!product) return;
    const text =
      `📦 <b>${product.name}</b>\n\n📝 ${product.description}\n\n` +
      `💰 Narx: ${formatPrice(product.price)}\n📁 Kategoriya: ${product.category?.name || '—'}\n` +
      `📊 Holat: ${product.isActive ? '✅ Faol' : '❌ Nofaol'}\n🛍 Sotilgan: ${product.soldCount} ta`;
    await ctx.editMessageText(text, {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('✏️ Tahrirlash', `admin_edit_product_${productId}`), Markup.button.callback(product.isActive ? '❌ Nofaol' : '✅ Faol', `admin_toggle_product_${productId}`)],
        [Markup.button.callback('🗑 O\'chirish', `admin_delete_product_${productId}`)],
        [Markup.button.callback('🔙 Orqaga', 'admin_products_list')],
      ]),
    });
    return;
  }

  // Edit product
  if (data.startsWith('admin_edit_product_')) {
    const productId = data.replace('admin_edit_product_', '');
    await ctx.answerCbQuery();
    const product = await Product.findById(productId);
    if (!product) return;
    setAdminState(userId, { step: 'edit_product_name', data: { productId } });
    await ctx.reply(
      `✏️ <b>${product.name}</b> ni tahrirlash\n\n1️⃣ Yangi nomini kiriting\n<i>("-" yozsangiz o'zgarmaydi)</i>`,
      { parse_mode: 'HTML' }
    );
    return;
  }

  // Toggle product
  if (data.startsWith('admin_toggle_product_')) {
    const product = await Product.findById(data.replace('admin_toggle_product_', ''));
    if (!product) return;
    product.isActive = !product.isActive;
    await product.save();
    await ctx.answerCbQuery(`${product.isActive ? '✅ Faol' : '❌ Nofaol'} qilindi`);
    return;
  }

  // Delete product
  if (data.startsWith('admin_delete_product_')) {
    await ctx.answerCbQuery();
    await Product.findByIdAndDelete(data.replace('admin_delete_product_', ''));
    await ctx.editMessageText('🗑 Mahsulot o\'chirildi.', {
      ...Markup.inlineKeyboard([[Markup.button.callback('🔙 Orqaga', 'admin_products_list')]]),
    });
    return;
  }

  // Order status update
  if (data.startsWith('order_status_')) {
    const parts = data.split('_');
    const newStatus = parts[parts.length - 1];
    const orderId = parts.slice(2, -1).join('_');
    const order = await Order.findById(orderId);
    if (!order) return ctx.answerCbQuery('Buyurtma topilmadi');
    order.status = newStatus;
    await order.save();
    await ctx.answerCbQuery(`✅ Holat: ${order.getStatusLabel()}`);
    try {
      await ctx.telegram.sendMessage(
        order.telegramId,
        `📦 Buyurtmangiz holati yangilandi!\n\n<b>#${order.orderId}</b>: ${order.getStatusEmoji()} <b>${order.getStatusLabel()}</b>`,
        { parse_mode: 'HTML' }
      );
    } catch (e) { logger.warn('Notify failed:', e.message); }
    const actionBtns = orderActionButtons(orderId, newStatus);
    try {
      actionBtns ? await ctx.editMessageReplyMarkup(actionBtns.reply_markup) : await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
    } catch (e) {}
    return;
  }
};

// ── Admin order view ──────────────────────────────────────────
const viewOrder = async (ctx) => {
  const orderId = ctx.callbackQuery.data.replace('admin_order_', '');
  await ctx.answerCbQuery();
  const order = await Order.findById(orderId);
  if (!order) return ctx.reply('Buyurtma topilmadi.');
  const text = formatOrderSummary(order);
  const actionBtns = orderActionButtons(orderId, order.status);
  actionBtns ? await ctx.replyWithHTML(text, actionBtns) : await ctx.replyWithHTML(text);
};

// ── Text input handler ────────────────────────────────────────
const handleAdminTextInput = async (ctx) => {
  const userId = ctx.from.id;
  const state = getAdminState(userId);
  const text = ctx.message?.text?.trim();
  if (!text || state.step === 'idle') return false;

  if (text === '🔙 Asosiy menyu' || text === '❌ Bekor qilish') {
    clearAdminState(userId);
    await ctx.reply('Amal bekor qilindi.', adminMenu());
    return true;
  }

  switch (state.step) {
    case 'add_category_emoji':
      state.data.emoji = text;
      state.step = 'add_category_name';
      setAdminState(userId, state);
      await ctx.reply('2️⃣ Kategoriya nomini kiriting:');
      return true;

    case 'add_category_name':
      await Category.create({ name: text, emoji: state.data.emoji });
      clearAdminState(userId);
      await ctx.replyWithHTML(`✅ <b>${state.data.emoji} ${text}</b> kategoriyasi qo'shildi!`, adminMenu());
      return true;

    case 'add_product_name':
      state.data.name = text;
      state.step = 'add_product_description';
      setAdminState(userId, state);
      await ctx.reply('3️⃣ Mahsulot tavsifini kiriting:');
      return true;

    case 'add_product_description':
      state.data.description = text;
      state.step = 'add_product_price';
      setAdminState(userId, state);
      await ctx.reply('4️⃣ Narxini kiriting (faqat raqam):');
      return true;

    case 'add_product_price': {
      const price = parseFloat(text.replace(/\s/g, ''));
      if (isNaN(price) || price <= 0) { await ctx.reply('⚠️ Noto\'g\'ri narx. Qayta kiriting:'); return true; }
      state.data.price = price;
      state.step = 'add_product_image';
      setAdminState(userId, state);
      await ctx.reply('5️⃣ Mahsulot rasmini yuboring 📸\n("o\'tkazib yuborish" — rasmsiz qo\'shish)');
      return true;
    }

    case 'add_product_image':
      state.data.imageUrl = (text.toLowerCase().includes('o\'tkazib') || text === 'skip') ? null : text;
      state.data.fileId = null;
      state.step = 'add_product_stock';
      setAdminState(userId, state);
      await ctx.reply('6️⃣ Mahsulot miqdorini kiriting (-1 = cheksiz):');
      return true;

    case 'add_product_stock': {
      const stock = parseInt(text);
      if (isNaN(stock)) { await ctx.reply('⚠️ Faqat butun son kiriting:'); return true; }
      state.data.stock = stock;
      const product = await Product.create({
        name: state.data.name,
        description: state.data.description,
        price: state.data.price,
        category: state.data.category,
        imageUrl: state.data.imageUrl || null,
        fileId: state.data.fileId || null,
        stock: state.data.stock,
      });
      clearAdminState(userId);
      const caption = `✅ <b>Mahsulot qo'shildi!</b>\n\n📦 <b>${product.name}</b>\n💰 ${formatPrice(product.price)}\n📊 Miqdor: ${product.stock === -1 ? 'Cheksiz' : product.stock}`;
      if (state.data.fileId) {
        await ctx.replyWithPhoto(state.data.fileId, { caption, parse_mode: 'HTML', ...adminMenu() });
      } else {
        await ctx.replyWithHTML(caption, adminMenu());
      }
      return true;
    }

    case 'edit_product_name':
      if (text !== '-') state.data.name = text;
      state.step = 'edit_product_price';
      setAdminState(userId, state);
      await ctx.reply('2️⃣ Yangi narxini kiriting ("-" o\'zgartirmaslik uchun):');
      return true;

    case 'edit_product_price': {
      if (text !== '-') {
        const price = parseFloat(text.replace(/\s/g, ''));
        if (!isNaN(price) && price > 0) state.data.price = price;
      }
      state.step = 'edit_product_description';
      setAdminState(userId, state);
      await ctx.reply('3️⃣ Yangi tavsifini kiriting ("-" o\'zgartirmaslik uchun):');
      return true;
    }

    case 'edit_product_description': {
      if (text !== '-') state.data.description = text;
      const updateData = {};
      if (state.data.name) updateData.name = state.data.name;
      if (state.data.price) updateData.price = state.data.price;
      if (state.data.description) updateData.description = state.data.description;
      await Product.findByIdAndUpdate(state.data.productId, updateData);
      clearAdminState(userId);
      await ctx.replyWithHTML('✅ <b>Mahsulot yangilandi!</b>', adminMenu());
      return true;
    }
  }
  return false;
};

// ── Photo handler ─────────────────────────────────────────────
const handleAdminPhotoInput = async (ctx) => {
  const userId = ctx.from.id;
  const state = getAdminState(userId);
  if (state.step !== 'add_product_image') return false;
  const photo = ctx.message.photo;
  if (!photo?.length) return false;
  state.data.fileId = photo[photo.length - 1].file_id;
  state.data.imageUrl = null;
  state.step = 'add_product_stock';
  setAdminState(userId, state);
  await ctx.reply('✅ Rasm qabul qilindi! 📸\n\n6️⃣ Mahsulot miqdorini kiriting (-1 = cheksiz):');
  return true;
};

// ── Orders ────────────────────────────────────────────────────
const listOrders = async (ctx, filter = {}) => {
  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(15);
  if (!orders.length) return ctx.reply('📭 Buyurtmalar mavjud emas.', adminMenu());
  let text = '📊 <b>Buyurtmalar:</b>\n\n';
  for (const o of orders) {
    text += `${o.getStatusEmoji()} <b>#${o.orderId}</b> — ${formatPrice(o.totalAmount)}\n👤 ${o.fullName} | 📅 ${formatDate(o.createdAt)}\n\n`;
  }
  const buttons = orders.map((o) => [Markup.button.callback(`${o.getStatusEmoji()} #${o.orderId} - ${o.getStatusLabel()}`, `admin_order_${o._id}`)]);
  await ctx.replyWithHTML(text, Markup.inlineKeyboard(buttons));
};

const paidOrdersHandler = async (ctx) => listOrders(ctx, { 'payment.status': 'paid' });

// ── Statistics ────────────────────────────────────────────────
const statisticsHandler = async (ctx) => {
  const [totalUsers, totalOrders, paidOrders, products] = await Promise.all([
    User.countDocuments(), Order.countDocuments(),
    Order.find({ 'payment.status': 'paid' }),
    Product.countDocuments({ isActive: true }),
  ]);
  const totalRevenue = paidOrders.reduce((s, o) => s + o.totalAmount, 0);
  const todayRevenue = paidOrders
    .filter((o) => o.payment.paidAt && o.payment.paidAt.toDateString() === new Date().toDateString())
    .reduce((s, o) => s + o.totalAmount, 0);
  await ctx.replyWithHTML(
    `📈 <b>Statistika</b>\n\n` +
    `👥 Foydalanuvchilar: <b>${totalUsers}</b>\n` +
    `📦 Jami buyurtmalar: <b>${totalOrders}</b>\n` +
    `✅ To'langan: <b>${paidOrders.length}</b>\n` +
    `🛍 Faol mahsulotlar: <b>${products}</b>\n\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `💰 <b>Daromad:</b>\n` +
    `  📅 Bugun: <b>${formatPrice(todayRevenue)}</b>\n` +
    `  📊 Jami: <b>${formatPrice(totalRevenue)}</b>`,
    adminMenu()
  );
};

const usersHandler = async (ctx) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(20);
  const total = await User.countDocuments();
  let text = `👥 <b>Foydalanuvchilar (${total} ta):</b>\n\n`;
  for (const u of users) text += `• ${u.firstName || 'Anonim'} (@${u.username || '—'}) — Buyurtmalar: ${u.totalOrders}\n`;
  await ctx.replyWithHTML(text, adminMenu());
};

module.exports = {
  listProducts, startAddProduct, addCategoryHandler, listCategoriesHandler,
  handleAdminCallbacks, handleAdminTextInput, handleAdminPhotoInput,
  listOrders, viewOrder, paidOrdersHandler, statisticsHandler, usersHandler,
};
