const { Telegraf } = require('telegraf');
const config = require('../config');
const { authMiddleware, adminOnly } = require('../middlewares/auth');
const { errorHandler } = require('../middlewares/errorHandler');
const { setBot } = require('../utils/notify');
const logger = require('../utils/logger');

const { startHandler, adminPanelHandler, contactHandler } = require('../handlers/start');
const { catalogHandler, showCategoryProducts, handleQuantityChange, addToCart } = require('../handlers/catalog');
const { cartHandler, removeFromCart, clearCart } = require('../handlers/cart');
const { startCheckout, handleCheckoutInput, handleContactShared, confirmOrder, editOrder, cancelCheckout, myOrdersHandler, cancelOrder } = require('../handlers/checkout');
const { sendInvoice, preCheckoutHandler, successfulPaymentHandler } = require('../handlers/payment');
const { listProducts, startAddProduct, addCategoryHandler, listCategoriesHandler, handleAdminCallbacks, handleAdminTextInput, handleAdminPhotoInput, listOrders, viewOrder, paidOrdersHandler, statisticsHandler, usersHandler } = require('../handlers/admin');

const createBot = () => {
  const bot = new Telegraf(config.bot.token);
  setBot(bot);

  bot.use(errorHandler);
  bot.use(authMiddleware);

  // ── Commands ──────────────────────────────────────────────
  bot.start(startHandler);
  bot.command('admin', adminPanelHandler);
  bot.command('add_category', adminOnly, addCategoryHandler);
  bot.command('categories', adminOnly, listCategoriesHandler);
  bot.command('orders', myOrdersHandler);
  bot.command('cart', cartHandler);

  // ── Main menu ─────────────────────────────────────────────
  bot.hears('🛍 Mahsulotlar', catalogHandler);
  bot.hears('🛒 Savat', cartHandler);
  bot.hears('📦 Buyurtmalarim', myOrdersHandler);
  bot.hears('☎️ Aloqa', contactHandler);
  bot.hears('🏠 Asosiy menyu', startHandler);

  // ── Admin menu ────────────────────────────────────────────
  bot.hears('➕ Mahsulot qo\'shish', adminOnly, startAddProduct);
  bot.hears('📋 Mahsulotlar', adminOnly, listProducts);
  bot.hears('📊 Buyurtmalar', adminOnly, (ctx) => listOrders(ctx));
  bot.hears('✅ To\'langan buyurtmalar', adminOnly, paidOrdersHandler);
  bot.hears('📈 Statistika', adminOnly, statisticsHandler);
  bot.hears('👥 Foydalanuvchilar', adminOnly, usersHandler);
  bot.hears('🔙 Asosiy menyu', startHandler);

  // ── Product callbacks ─────────────────────────────────────
  bot.action(/^qty_(inc|dec|info)_/, handleQuantityChange);
  bot.action(/^add_cart_/, addToCart);
  bot.action(/^remove_cart_/, removeFromCart);
  bot.action('clear_cart', clearCart);

  // ── Checkout callbacks ────────────────────────────────────
  bot.action('checkout', startCheckout);
  bot.action('confirm_order', confirmOrder);
  bot.action('edit_order', editOrder);
  bot.action('cancel_checkout', cancelCheckout);
  bot.action(/^cancel_order_/, cancelOrder);

  // ── Payment ───────────────────────────────────────────────
  bot.action(/^pay_/, sendInvoice);
  bot.on('pre_checkout_query', preCheckoutHandler);
  bot.on('successful_payment', successfulPaymentHandler);

  // ── Admin order view ──────────────────────────────────────
  bot.action(/^admin_order_/, adminOnly, viewOrder);

  // ── Order status ──────────────────────────────────────────
  bot.action(/^order_status_/, adminOnly, handleAdminCallbacks);

  // ── All other admin callbacks ─────────────────────────────
  bot.action(/^admin_/, adminOnly, handleAdminCallbacks);

  // ── Contact ───────────────────────────────────────────────
  bot.on('contact', handleContactShared);

  // ── Photo ─────────────────────────────────────────────────
  bot.on('photo', async (ctx) => {
    if (ctx.isAdmin) {
      const handled = await handleAdminPhotoInput(ctx);
      if (handled) return;
    }
    await ctx.reply('📸 Rasm qabul qilindi.');
  });

  // ── Text ──────────────────────────────────────────────────
  bot.on('text', async (ctx) => {
    const text = ctx.message.text;
    if (text.startsWith('/')) return;

    if (ctx.isAdmin) {
      const handled = await handleAdminTextInput(ctx);
      if (handled) return;
    }

    const handledCheckout = await handleCheckoutInput(ctx);
    if (handledCheckout) return;

    const categories = await require('../models/Category').find({ isActive: true });
    const matched = categories.find((c) => `${c.emoji} ${c.name}` === text);
    if (matched) { await showCategoryProducts(ctx, text); return; }

    await ctx.reply('Quyidagi tugmalardan foydalaning 👇', {
      reply_markup: require('../utils/keyboards').mainMenu().reply_markup,
    });
  });

  bot.catch((err, ctx) => logger.error(`Bot error:`, err));

  return bot;
};

module.exports = createBot;
