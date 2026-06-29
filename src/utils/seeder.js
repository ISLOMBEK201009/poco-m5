require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');
const config = require('../config');

const seed = async () => {
  await mongoose.connect(config.db.uri);
  console.log('✅ Connected to MongoDB');

  // Clear existing
  await Category.deleteMany({});
  await Product.deleteMany({});

  // Categories
  const categories = await Category.insertMany([
    { name: 'Elektronika', emoji: '📱', order: 1 },
    { name: 'Kiyim-kechak', emoji: '👗', order: 2 },
    { name: 'Oziq-ovqat', emoji: '🍎', order: 3 },
    { name: 'Uy-ro\'zg\'or', emoji: '🏠', order: 4 },
    { name: 'Sport', emoji: '⚽', order: 5 },
  ]);

  console.log(`✅ ${categories.length} ta kategoriya qo'shildi`);

  const electronics = categories[0];
  const clothing = categories[1];
  const food = categories[2];
  const home = categories[3];
  const sport = categories[4];

  // Products
  const products = await Product.insertMany([
    {
      name: 'iPhone 15 Pro',
      description: 'Apple iPhone 15 Pro 256GB, titanium dizayn, A17 Pro chip. Yangi va original.',
      price: 15000000,
      discountPrice: 13500000,
      category: electronics._id,
      imageUrl: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400',
      stock: 5,
    },
    {
      name: 'Samsung Galaxy S24',
      description: 'Samsung Galaxy S24 Ultra, 512GB, AI funksiyalari bilan. Rasmiy kafolat.',
      price: 12000000,
      category: electronics._id,
      imageUrl: 'https://images.unsplash.com/photo-1706779848259-79f3e0f85946?w=400',
      stock: 8,
    },
    {
      name: 'Nike Air Max 270',
      description: 'Qulay sport poyabzal. O\'lchamlar: 40-45. Asl Nike mahsuloti.',
      price: 850000,
      discountPrice: 720000,
      category: clothing._id,
      imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400',
      stock: 20,
    },
    {
      name: 'Adidas Hoodie',
      description: 'Yumshoq va issiq hoodie. O\'lchamlar: S, M, L, XL. Har xil ranglar mavjud.',
      price: 350000,
      category: clothing._id,
      imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=400',
      stock: 30,
    },
    {
      name: 'Organik asal (1kg)',
      description: 'Tog\' asali. 100% tabiiy, qo\'shimchalarsiz. Fermerdan to\'g\'ridan-to\'g\'ri.',
      price: 65000,
      category: food._id,
      imageUrl: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400',
      stock: -1,
    },
    {
      name: 'Dyson V15 Detect',
      description: 'Simsiz changso\'rg\'ich. Lazer texnologiyasi. 60 daqiqa ishlash vaqti.',
      price: 4500000,
      category: home._id,
      imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
      stock: 3,
    },
    {
      name: 'Futbol to\'pi',
      description: 'Professional futbol to\'pi. FIFA standartlariga mos. O\'lcham: 5.',
      price: 120000,
      category: sport._id,
      imageUrl: 'https://images.unsplash.com/photo-1614632537190-23e4146777db?w=400',
      stock: 15,
    },
  ]);

  console.log(`✅ ${products.length} ta mahsulot qo'shildi`);
  console.log('\n🎉 Seeding muvaffaqiyatli yakunlandi!');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch((e) => {
  console.error('❌ Seeding xatosi:', e);
  process.exit(1);
});
