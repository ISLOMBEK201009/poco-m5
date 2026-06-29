# 🛍 Telegram Shop Bot

Professional Telegram do'kon boti — Node.js, Telegraf, MongoDB va Telegram Payments bilan.

## 🚀 Xususiyatlar

- **Mahsulotlar katalogi** — kategoriyalar, rasm, narx, tavsif
- **Savat (Cart)** — qo'shish, o'chirish, miqdor o'zgartirish
- **Buyurtma jarayoni** — F.I.Sh, telefon, manzil kiritish
- **Telegram Payments** — UzCard, Humo, Visa, Mastercard orqali to'lov
- **To'lov tarixi** — har bir tranzaksiya uchun unikal ID
- **Admin panel** — mahsulot qo'shish/tahrirlash/o'chirish, buyurtmalarni boshqarish
- **Statistika** — daromad, foydalanuvchilar, buyurtmalar

## 📁 Folder Structure

```
telegram-shop-bot/
├── src/
│   ├── bot/
│   │   └── index.js          # Bot setup, routes
│   ├── config/
│   │   ├── index.js          # Konfiguratsiya
│   │   └── database.js       # MongoDB connection
│   ├── handlers/
│   │   ├── start.js          # /start, /admin, aloqa
│   │   ├── catalog.js        # Mahsulotlar katalogi
│   │   ├── cart.js           # Savat
│   │   ├── checkout.js       # Buyurtma jarayoni
│   │   ├── payment.js        # Telegram Payments
│   │   └── admin.js          # Admin panel
│   ├── middlewares/
│   │   ├── auth.js           # Autentifikatsiya
│   │   └── errorHandler.js   # Xato boshqaruv
│   ├── models/
│   │   ├── User.js           # Foydalanuvchi modeli
│   │   ├── Category.js       # Kategoriya modeli
│   │   ├── Product.js        # Mahsulot modeli
│   │   └── Order.js          # Buyurtma modeli
│   ├── utils/
│   │   ├── keyboards.js      # Klaviaturalar
│   │   ├── helpers.js        # Yordamchi funksiyalar
│   │   ├── logger.js         # Logging
│   │   ├── notify.js         # Admin bildirishnomalar
│   │   └── seeder.js         # Test ma'lumotlar
│   └── index.js              # Entry point
├── logs/                     # Log fayllar
├── .env.example
├── .gitignore
└── package.json
```

## ⚙️ O'rnatish

### 1. Talablar

- Node.js 18+
- MongoDB
- Telegram Bot Token (@BotFather dan)
- Payment Provider Token (@BotFather → Payments)

### 2. O'rnatish

```bash
git clone <repo-url>
cd telegram-shop-bot
npm install
```

### 3. .env fayl

```bash
cp .env.example .env
```

`.env` faylini tahrirlang:

```env
BOT_TOKEN=1234567890:AABBccdd...        # @BotFather dan
ADMIN_IDS=123456789,987654321           # Telegram ID (virgul bilan)
MONGODB_URI=mongodb://localhost:27017/telegram-shop
PAYMENT_PROVIDER_TOKEN=390540521:TEST:...  # @BotFather → Payments
SHOP_NAME=MyShop
SHOP_PHONE=+998901234567
```

### 4. Boshlang'ich ma'lumotlar (ixtiyoriy)

```bash
npm run seed
```

### 5. Ishga tushirish

```bash
# Production
npm start

# Development (auto-restart)
npm run dev
```

## 💳 To'lov sozlash

### Payment Provider Token olish

1. @BotFather → /mybots → botingiz → Bot Settings → Payments
2. To'lov provayderini tanlang:
   - **Payme** (UzCard, Humo)
   - **Click** (UzCard, Humo, Visa, MC)
   - **Stripe** (Visa, MC, AmEx)
3. Provider token'ni `.env` ga kiriting

### Test rejimi

Test uchun `_TEST_` bilan tugaydigan token ishlating.
Test kartasi: `4242 4242 4242 4242`

## 👑 Admin buyruqlari

Admin bo'lish uchun `.env` dagi `ADMIN_IDS` ga Telegram ID qo'shing.

```
/admin                    → Admin panelga kirish
➕ Mahsulot qo'shish      → Yangi mahsulot
📋 Mahsulotlar            → Barcha mahsulotlar
📊 Buyurtmalar            → Barcha buyurtmalar
✅ To'langan buyurtmalar  → Faqat to'langan
📈 Statistika             → Daromad va raqamlar
👥 Foydalanuvchilar       → Ro'yxatdan o'tganlar
```

## 👤 Foydalanuvchi buyruqlari

```
/start          → Botni ishga tushirish
🛍 Mahsulotlar  → Katalog
🛒 Savat        → Savat
📦 Buyurtmalarim → Buyurtmalar tarixi
☎️ Aloqa        → Aloqa ma'lumotlari
```

## 🔄 Buyurtma holatlari

```
⏳ pending     → Kutilmoqda (to'lov kerak)
✅ paid        → To'langan
🔄 processing  → Tayyorlanmoqda
🚚 shipped     → Yetkazilmoqda
📦 delivered   → Yetkazildi
❌ cancelled   → Bekor qilindi
```

## 🛡 Xavfsizlik

- Admin ID lar `.env` da saqlanadi
- Har bir amal foydalanuvchi autentifikatsiyasidan o'tadi
- To'lov Telegram serverlari tomonidan tasdiqlанади
- Har bir tranzaksiya uchun unikal UUID yaratiladi
- MongoDB injection'dan himoyalangan (Mongoose)

## 📊 Logging

Loglar `logs/` papkasida saqlanadi:
- `combined.log` — barcha loglar
- `error.log` — faqat xatolar

## 🐛 Muammolar

**Bot ishlamayapti?**
- `BOT_TOKEN` to'g'riligini tekshiring
- MongoDB ishlaётganini tekshiring

**To'lov ishlamayapti?**
- `PAYMENT_PROVIDER_TOKEN` ni tekshiring
- @BotFather da payments yoqilganini tekshiring

**Rasmlar yuklanmayapti?**
- URL to'g'riligini tekshiring
- Bot'ga photo yuklash ruxsati bering
