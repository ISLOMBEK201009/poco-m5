const logger = require('../utils/logger');

const errorHandler = async (ctx, next) => {
  try {
    await next();
  } catch (error) {
    logger.error(`Error for user ${ctx.from?.id}:`, error);

    const message =
      error.code === 11000
        ? '❌ Bu ma\'lumot allaqachon mavjud.'
        : '❌ Xatolik yuz berdi. Iltimos, qayta urinib ko\'ring.';

    try {
      await ctx.reply(message);
    } catch (e) {
      logger.error('Error sending error message:', e);
    }
  }
};

module.exports = { errorHandler };
