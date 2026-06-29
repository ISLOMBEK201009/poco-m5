const connectDB = require('./config/database');
const createBot = require('./bot');
const logger = require('./utils/logger');
const config = require('./config');

const main = async () => {
  // Validate required env vars
  if (!config.bot.token) {
    logger.error('❌ BOT_TOKEN .env faylida ko\'rsatilmagan!');
    process.exit(1);
  }

  if (!config.payment.providerToken) {
    logger.warn('⚠️  PAYMENT_PROVIDER_TOKEN ko\'rsatilmagan. To\'lov ishlamas!');
  }

  if (config.bot.adminIds.length === 0) {
    logger.warn('⚠️  ADMIN_IDS ko\'rsatilmagan. Admin funksiyalari ishlamaydi!');
  }

  // Connect to MongoDB
  await connectDB();

  // Create and launch bot
  const bot = createBot();

  // Graceful shutdown
  process.once('SIGINT', () => {
    logger.info('🛑 SIGINT received, stopping bot...');
    bot.stop('SIGINT');
    process.exit(0);
  });

  process.once('SIGTERM', () => {
    logger.info('🛑 SIGTERM received, stopping bot...');
    bot.stop('SIGTERM');
    process.exit(0);
  });

  // Launch
  await bot.launch({
    dropPendingUpdates: true,
  });

  logger.info(`🚀 Bot ishga tushdi! @${bot.botInfo?.username || 'bot'}`);
  logger.info(`👑 Adminlar: ${config.bot.adminIds.join(', ') || 'yo\'q'}`);
  logger.info(`🏪 Do'kon: ${config.shop.name}`);
};

main().catch((err) => {
  logger.error('❌ Critical error:', err);
  process.exit(1);
});
