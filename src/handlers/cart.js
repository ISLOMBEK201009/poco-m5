const Product = require('../models/Product');
const { cartInlineButtons, mainMenu } = require('../utils/keyboards');
const { formatCartSummary } = require('../utils/helpers');

const cartHandler = async (ctx) => {
  const user = ctx.user;
  await user.populate('cart.product');

  if (!user.cart || user.cart.length === 0) {
    return ctx.replyWithHTML(
      '🛒 <b>Savatingiz bo\'sh</b>\n\nMahsulotlar qo\'shish uchun katalogga o\'ting.',
      mainMenu()
    );
  }

  const summary = formatCartSummary(user);

  const validItems = user.cart.filter((i) => i.product && i.product.isActive);
  if (validItems.length !== user.cart.length) {
    user.cart = validItems;
    await user.save();
  }

  await ctx.replyWithHTML(summary, cartInlineButtons(
    user.cart.map((i) => ({
      product: i.product?._id || i.product,
      productName: i.product?.name || 'Mahsulot',
      quantity: i.quantity,
    }))
  ));
};

const removeFromCart = async (ctx) => {
  const productId = ctx.callbackQuery.data.replace('remove_cart_', '');
  const user = ctx.user;

  user.cart = user.cart.filter((i) => i.product?.toString() !== productId);
  await user.save();

  await ctx.answerCbQuery('✅ Savatdan o\'chirildi');

  if (user.cart.length === 0) {
    try {
      await ctx.editMessageText('🛒 Savatingiz bo\'sh');
    } catch (e) {
      await ctx.reply('🛒 Savatingiz bo\'sh', mainMenu());
    }
    return;
  }

  await user.populate('cart.product');
  const summary = formatCartSummary(user);

  try {
    await ctx.editMessageText(summary, {
      parse_mode: 'HTML',
      ...cartInlineButtons(
        user.cart.map((i) => ({
          product: i.product?._id || i.product,
          productName: i.product?.name || 'Mahsulot',
          quantity: i.quantity,
        }))
      ),
    });
  } catch (e) {
    await ctx.replyWithHTML(summary, cartInlineButtons(
      user.cart.map((i) => ({
        product: i.product?._id || i.product,
        productName: i.product?.name || 'Mahsulot',
        quantity: i.quantity,
      }))
    ));
  }
};

const clearCart = async (ctx) => {
  const user = ctx.user;
  user.cart = [];
  await user.save();
  await ctx.answerCbQuery('✅ Savat tozalandi');
  try {
    await ctx.editMessageText('🛒 Savatingiz tozalandi.', { reply_markup: {} });
  } catch (e) {
    await ctx.reply('🛒 Savatingiz tozalandi.', mainMenu());
  }
};

module.exports = { cartHandler, removeFromCart, clearCart };
