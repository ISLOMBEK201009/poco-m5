const { Markup } = require('telegraf');

const mainMenu = () =>
  Markup.keyboard([
    ['🛍 Mahsulotlar', '🛒 Savat'],
    ['📦 Buyurtmalarim', '☎️ Aloqa'],
  ]).resize();

const adminMenu = () =>
  Markup.keyboard([
    ['➕ Mahsulot qo\'shish', '📋 Mahsulotlar'],
    ['📊 Buyurtmalar', '✅ To\'langan buyurtmalar'],
    ['📈 Statistika', '👥 Foydalanuvchilar'],
    ['🔙 Asosiy menyu'],
  ]).resize();

const backButton = () =>
  Markup.keyboard([['🔙 Orqaga']]).resize();

const backToMainButton = () =>
  Markup.keyboard([['🏠 Asosiy menyu']]).resize();

const cancelButton = () =>
  Markup.keyboard([['❌ Bekor qilish']]).resize();

const contactButton = () =>
  Markup.keyboard([[Markup.button.contactRequest('📱 Telefon raqamni yuborish')], ['❌ Bekor qilish']]).resize();

const categoryButtons = (categories) => {
  const buttons = categories.map((cat) => [`${cat.emoji} ${cat.name}`]);
  buttons.push(['🏠 Asosiy menyu']);
  return Markup.keyboard(buttons).resize();
};

const productInlineButtons = (productId, quantity = 1) =>
  Markup.inlineKeyboard([
    [
      Markup.button.callback('➖', `qty_dec_${productId}`),
      Markup.button.callback(`${quantity} dona`, `qty_info_${productId}`),
      Markup.button.callback('➕', `qty_inc_${productId}`),
    ],
    [Markup.button.callback('🛒 Savatga qo\'shish', `add_cart_${productId}_${quantity}`)],
  ]);

const cartInlineButtons = (items) => {
  const buttons = items.map((item, idx) => [
    Markup.button.callback(
      `❌ ${item.productName} (${item.quantity}x)`,
      `remove_cart_${item.product}`
    ),
  ]);
  buttons.push([Markup.button.callback('🗑 Savatni tozalash', 'clear_cart')]);
  buttons.push([Markup.button.callback('✅ Buyurtma berish', 'checkout')]);
  return Markup.inlineKeyboard(buttons);
};

const paymentInlineButton = (orderId) =>
  Markup.inlineKeyboard([
    [Markup.button.callback('💳 Karta orqali to\'lash', `pay_${orderId}`)],
    [Markup.button.callback('❌ Buyurtmani bekor qilish', `cancel_order_${orderId}`)],
  ]);

const orderActionButtons = (orderId, currentStatus) => {
  const nextStatuses = {
    paid: ['processing'],
    processing: ['shipped'],
    shipped: ['delivered'],
  };
  const statusLabels = {
    processing: '🔄 Tayyorlanmoqda',
    shipped: '🚚 Yetkazilmoqda',
    delivered: '📦 Yetkazildi',
  };
  const buttons = [];
  if (nextStatuses[currentStatus]) {
    nextStatuses[currentStatus].forEach((status) => {
      buttons.push([Markup.button.callback(statusLabels[status], `order_status_${orderId}_${status}`)]);
    });
  }
  if (!['delivered', 'cancelled'].includes(currentStatus)) {
    buttons.push([Markup.button.callback('❌ Bekor qilish', `order_status_${orderId}_cancelled`)]);
  }
  return buttons.length ? Markup.inlineKeyboard(buttons) : null;
};

const confirmOrderButton = () =>
  Markup.inlineKeyboard([
    [Markup.button.callback('✅ Tasdiqlash', 'confirm_order')],
    [Markup.button.callback('✏️ Tahrirlash', 'edit_order')],
    [Markup.button.callback('❌ Bekor qilish', 'cancel_checkout')],
  ]);

const adminProductActions = (productId) =>
  Markup.inlineKeyboard([
    [
      Markup.button.callback('✏️ Tahrirlash', `admin_edit_product_${productId}`),
      Markup.button.callback('🗑 O\'chirish', `admin_delete_product_${productId}`),
    ],
    [Markup.button.callback('🔙 Orqaga', 'admin_products_list')],
  ]);

module.exports = {
  mainMenu,
  adminMenu,
  backButton,
  backToMainButton,
  cancelButton,
  contactButton,
  categoryButtons,
  productInlineButtons,
  cartInlineButtons,
  paymentInlineButton,
  orderActionButtons,
  confirmOrderButton,
  adminProductActions,
};
