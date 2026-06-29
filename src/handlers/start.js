const { mainMenu, adminMenu } = require('../utils/keyboards');
const config = require('../config');

const startHandler = async (ctx) => {
  const name = ctx.user?.firstName || ctx.from?.first_name || 'Mehmon';
  const isAdmin = ctx.isAdmin;

  const welcomeText =
    `🛍 <b>${config.shop.name}</b> ga xush kelibsiz, ${name}!\n\n` +
    `🌟 Bizning do'konimizda sifatli mahsulotlarni qulay narxlarda topasiz.\n\n` +
    `📱 Buyurtma berish uchun quyidagi tugmalardan foydalaning:`;

  await ctx.replyWithHTML(welcomeText, mainMenu());

  if (isAdmin) {
    await ctx.reply('👑 Admin paneliga kirish uchun /admin buyrug\'ini yuboring.');
  }
};

const adminPanelHandler = async (ctx) => {
  if (!ctx.isAdmin) {
    return ctx.reply('⛔ Ruxsat yo\'q!');
  }
  await ctx.replyWithHTML(
    '👑 <b>Admin Panel</b>\n\nQuyidagi amallardan birini tanlang:',
    adminMenu()
  );
};

const contactHandler = async (ctx) => {
  const text =
    `☎️ <b>Aloqa ma'lumotlari</b>\n\n` +
    `🏢 Do'kon: <b>${config.shop.name}</b>\n` +
    `📱 Telefon: <b>${config.shop.phone}</b>\n` +
    `📍 Manzil: <b>${config.shop.address}</b>\n\n` +
    `⏰ Ish vaqti: Dushanba – Shanba, 09:00 – 18:00`;

  await ctx.replyWithHTML(text);
};

module.exports = { startHandler, adminPanelHandler, contactHandler };
