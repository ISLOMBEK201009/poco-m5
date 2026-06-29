const moment = require('moment');
moment.locale('uz');

const formatPrice = (amount) =>
  new Intl.NumberFormat('uz-UZ').format(amount) + ' so\'m';

const formatDate = (date) =>
  moment(date).format('DD.MM.YYYY HH:mm');

const formatOrderSummary = (order) => {
  const itemsList = order.items
    .map((item) => `  • ${item.productName} × ${item.quantity} = ${formatPrice(item.total)}`)
    .join('\n');

  return (
    `📋 <b>Buyurtma #${order.orderId}</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `👤 <b>Mijoz:</b> ${order.fullName}\n` +
    `📱 <b>Telefon:</b> ${order.phone}\n` +
    `📍 <b>Manzil:</b> ${order.address}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `🛍 <b>Mahsulotlar:</b>\n${itemsList}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `💰 <b>Jami:</b> ${formatPrice(order.totalAmount)}\n` +
    `${order.getStatusEmoji()} <b>Holat:</b> ${order.getStatusLabel()}\n` +
    `📅 <b>Sana:</b> ${formatDate(order.createdAt)}`
  );
};

const formatProductCard = (product) => {
  const price = product.getEffectivePrice
    ? product.getEffectivePrice()
    : product.discountPrice || product.price;
  let text =
    `<b>${product.name}</b>\n\n` +
    `📝 ${product.description}\n\n`;

  if (product.discountPrice && product.discountPrice < product.price) {
    text += `💸 <s>${formatPrice(product.price)}</s>\n`;
    text += `🔥 <b>${formatPrice(product.discountPrice)}</b> (chegirma!)\n`;
  } else {
    text += `💰 <b>${formatPrice(product.price)}</b>\n`;
  }

  if (product.stock !== undefined && product.stock !== -1) {
    text += `📦 Qoldiq: ${product.stock} dona\n`;
  }

  return text;
};

const formatCartSummary = (user) => {
  if (!user.cart || user.cart.length === 0) {
    return '🛒 Savatingiz bo\'sh';
  }

  const itemsList = user.cart
    .map(
      (item) =>
        `  • ${item.product?.name || 'Mahsulot'} × ${item.quantity} = ${formatPrice(item.price * item.quantity)}`
    )
    .join('\n');

  const total = user.getCartTotal ? user.getCartTotal() : user.cart.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    `🛒 <b>Savatingiz:</b>\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `${itemsList}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `💰 <b>Jami: ${formatPrice(total)}</b>`
  );
};

const chunkArray = (arr, size) => {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
};

const escapeHtml = (text) =>
  text
    ? text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    : '';

module.exports = {
  formatPrice,
  formatDate,
  formatOrderSummary,
  formatProductCard,
  formatCartSummary,
  chunkArray,
  escapeHtml,
};
