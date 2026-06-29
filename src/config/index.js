require('dotenv').config();

module.exports = {
  bot: {
    token: process.env.BOT_TOKEN,
    adminIds: (process.env.ADMIN_IDS || '').split(',').map(id => parseInt(id.trim())).filter(Boolean),
  },
  db: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/telegram-shop',
  },
  payment: {
    providerToken: process.env.PAYMENT_PROVIDER_TOKEN,
    currency: process.env.SHOP_CURRENCY || 'UZS',
  },
  shop: {
    name: process.env.SHOP_NAME || 'MyShop',
    description: process.env.SHOP_DESCRIPTION || 'Online Telegram Do\'kon',
    phone: process.env.SHOP_PHONE || '+998901234567',
    address: process.env.SHOP_ADDRESS || 'Toshkent, O\'zbekiston',
  },
  app: {
    nodeEnv: process.env.NODE_ENV || 'development',
    logLevel: process.env.LOG_LEVEL || 'info',
  },
};
