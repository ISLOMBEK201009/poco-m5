const User = require('../models/User');
const config = require('../config');
const logger = require('../utils/logger');

const authMiddleware = async (ctx, next) => {
  try {
    const telegramId = ctx.from?.id;
    if (!telegramId) return next();

    let user = await User.findOne({ telegramId });

    if (!user) {
      user = await User.create({
        telegramId,
        username: ctx.from.username,
        firstName: ctx.from.first_name,
        lastName: ctx.from.last_name,
      });
      logger.info(`New user registered: ${telegramId} (@${ctx.from.username})`);
    } else {
      // Update user info if changed
      const updates = {};
      if (ctx.from.username !== user.username) updates.username = ctx.from.username;
      if (ctx.from.first_name !== user.firstName) updates.firstName = ctx.from.first_name;
      if (ctx.from.last_name !== user.lastName) updates.lastName = ctx.from.last_name;
      if (Object.keys(updates).length) {
        Object.assign(user, updates);
        await user.save();
      }
    }

    if (user.isBlocked) {
      return ctx.reply('❌ Siz bloklandingiz. Murojaat uchun: ' + config.shop.phone);
    }

    ctx.user = user;
    ctx.isAdmin = config.bot.adminIds.includes(telegramId);

    return next();
  } catch (error) {
    logger.error('Auth middleware error:', error);
    return next();
  }
};

const adminOnly = async (ctx, next) => {
  if (!ctx.isAdmin) {
    return ctx.reply('⛔ Bu buyruq faqat adminlar uchun!');
  }
  return next();
};

module.exports = { authMiddleware, adminOnly };
