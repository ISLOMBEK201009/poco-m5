const Category = require('../models/Category');
const Product = require('../models/Product');
const { categoryButtons, productInlineButtons, mainMenu } = require('../utils/keyboards');
const { formatProductCard } = require('../utils/helpers');
const logger = require('../utils/logger');

// Session-like state using a simple Map
const userProductState = new Map();

const catalogHandler = async (ctx) => {
  const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 });

  if (!categories.length) {
    return ctx.replyWithHTML('📭 Hozircha kategoriyalar mavjud emas.', mainMenu());
  }

  await ctx.replyWithHTML(
    '🛍 <b>Mahsulotlar katalogi</b>\n\nKategoriyani tanlang:',
    categoryButtons(categories)
  );
};

const showCategoryProducts = async (ctx, categoryName) => {
  const categories = await Category.find({ isActive: true });
  const category = categories.find(
    (c) => `${c.emoji} ${c.name}` === categoryName || c.name === categoryName
  );

  if (!category) return;

  const products = await Product.find({ category: category._id, isActive: true }).sort({
    soldCount: -1,
    name: 1,
  });

  if (!products.length) {
    return ctx.replyWithHTML(
      `📭 <b>${category.name}</b> kategoriyasida mahsulotlar mavjud emas.`,
      categoryButtons(categories)
    );
  }

  await ctx.replyWithHTML(
    `${category.emoji} <b>${category.name}</b> — ${products.length} ta mahsulot\n\nMahsulotni tanlang:`
  );

  for (const product of products) {
    const caption = formatProductCard(product);
    const qty = 1;

    try {
      if (product.fileId) {
        await ctx.replyWithPhoto(product.fileId, {
          caption,
          parse_mode: 'HTML',
          ...productInlineButtons(product._id, qty),
        });
      } else if (product.imageUrl) {
        const msg = await ctx.replyWithPhoto(product.imageUrl, {
          caption,
          parse_mode: 'HTML',
          ...productInlineButtons(product._id, qty),
        });
        // Cache file_id for next time
        if (msg.photo) {
          product.fileId = msg.photo[msg.photo.length - 1].file_id;
          await product.save();
        }
      } else {
        await ctx.replyWithHTML(caption, productInlineButtons(product._id, qty));
      }
    } catch (err) {
      logger.warn(`Could not send product image for ${product.name}:`, err.message);
      await ctx.replyWithHTML(caption, productInlineButtons(product._id, qty));
    }
  }
};

// Handle quantity changes
const handleQuantityChange = async (ctx) => {
  const data = ctx.callbackQuery.data;
  const [action, , productId] = data.split('_');

  const stateKey = `${ctx.from.id}_${productId}`;
  let qty = userProductState.get(stateKey) || 1;

  if (action === 'qty' && data.includes('inc')) qty = Math.min(qty + 1, 99);
  if (action === 'qty' && data.includes('dec')) qty = Math.max(qty - 1, 1);

  userProductState.set(stateKey, qty);

  const product = await Product.findById(productId);
  if (!product) return ctx.answerCbQuery('Mahsulot topilmadi');

  try {
    await ctx.editMessageReplyMarkup(productInlineButtons(product._id, qty).reply_markup);
    await ctx.answerCbQuery(`${qty} dona`);
  } catch (e) {
    await ctx.answerCbQuery();
  }
};

// Add to cart
const addToCart = async (ctx) => {
  const parts = ctx.callbackQuery.data.split('_');
  // add_cart_{productId}_{qty}
  const productId = parts[2];
  const qty = parseInt(parts[3]) || 1;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    return ctx.answerCbQuery('❌ Mahsulot mavjud emas');
  }

  if (!product.isInStock()) {
    return ctx.answerCbQuery('❌ Mahsulot tugagan');
  }

  const user = ctx.user;
  const price = product.getEffectivePrice();
  const existingIdx = user.cart.findIndex((i) => i.product?.toString() === productId);

  if (existingIdx >= 0) {
    user.cart[existingIdx].quantity += qty;
  } else {
    user.cart.push({ product: product._id, quantity: qty, price });
  }

  await user.save();

  // Reset quantity state
  userProductState.delete(`${ctx.from.id}_${productId}`);

  await ctx.answerCbQuery(`✅ ${product.name} savatga qo'shildi!`, { show_alert: true });
};

module.exports = {
  catalogHandler,
  showCategoryProducts,
  handleQuantityChange,
  addToCart,
};
