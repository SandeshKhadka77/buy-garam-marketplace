import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Vendor from '../models/Vendor.js';
import Category from '../models/Category.js';

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
await connectDB();

/* SLUG GENERATOR */
const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/* VENDORS */
const vendors = [
  {
    name: 'Garam Sports',
    description: 'Premier supplier of professional sports gear.',
    logo: '/uploads/logos/garam-sports.png',
    contact: {
      email: 'contact@garamsports.com',
      phone: '9800000001',
    },
  },
  {
    name: 'Tech Zone',
    description: 'Your one-stop shop for gaming peripherals and accessories.',
    logo: '/uploads/logos/tech-zone.png',
    contact: {
      email: 'sales@techzone.com',
      phone: '9800000002',
    },
  },
];

/* USERS */
const users = [
  {
    name: 'Admin User',
    email: 'admin@buygaram.com',
    password: 'admin123',
    isAdmin: true,
    role: 'admin',
  },
  {
    name: 'Ram Shrestha',
    email: 'ram@example.com',
    password: 'password123',
    role: 'vendor',
  },
  {
    name: 'Sita Karki',
    email: 'sita@example.com',
    password: 'password123',
    role: 'customer',
  },
];

/* PRODUCTS */
const products = [
  // Apparel - Sports (2)
  {
    name: 'Cricket Match Jersey Pro',
    description: 'Breathable cricket jersey with sweat-wicking fabric and athletic fit for long innings.',
    price: 1899,
    comparePrice: 2499,
    images: ['https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=600'],
    category: 'Apparel',
    subCategory: 'Sports',
    brand: 'SG',
    countInStock: 60,
    isFeatured: true,
    rating: 4.4,
    numReviews: 26,
    tags: ['cricket', 'jersey', 'apparel'],
    sku: 'PG-APP-001',
  },
  {
    name: 'Football Club Jersey Elite',
    description: 'Lightweight football jersey with quick-dry mesh zones for training and match day.',
    price: 2199,
    comparePrice: 2899,
    images: ['https://images.unsplash.com/photo-1543326727-cf6c39e8f84c?w=600'],
    category: 'Apparel',
    subCategory: 'Sports',
    brand: 'Adidas',
    countInStock: 55,
    isFeatured: true,
    rating: 4.6,
    numReviews: 31,
    tags: ['football', 'jersey', 'sportswear'],
    sku: 'PG-APP-002',
  },

  // Apparel - Gym (2)
  {
    name: 'Gym Compression Tee',
    description: 'Body-fit compression top to support intense lifting and circuit sessions.',
    price: 1999,
    comparePrice: 2599,
    images: ['https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600'],
    category: 'Apparel',
    subCategory: 'Gym',
    brand: 'Under Armour',
    countInStock: 46,
    isFeatured: true,
    rating: 4.7,
    numReviews: 35,
    tags: ['gym', 'compression', 'tee'],
    sku: 'PG-APP-009',
  },
  {
    name: 'High-Waist Gym Leggings',
    description: 'Stretch leggings with squat-safe fabric and supportive high-rise fit.',
    price: 2299,
    comparePrice: 2899,
    images: ['https://images.unsplash.com/photo-1518611012118-696072aa579a?w=600'],
    category: 'Apparel',
    subCategory: 'Gym',
    brand: 'Puma',
    countInStock: 40,
    isFeatured: true,
    rating: 4.6,
    numReviews: 30,
    tags: ['gym', 'leggings', 'fitness'],
    sku: 'PG-APP-010',
  },

  // Accessories - Gaming (2)
  {
    name: 'Razer BlackShark V2 Headset',
    description: 'Competitive gaming headset with clear mic pickup and immersive directional sound.',
    price: 8999,
    comparePrice: 10500,
    images: ['https://images.unsplash.com/photo-1599669454699-248893623440?w=600'],
    category: 'Accessories',
    subCategory: 'Gaming',
    brand: 'Razer',
    countInStock: 20,
    isFeatured: true,
    rating: 4.8,
    numReviews: 48,
    tags: ['headset', 'gaming', 'audio'],
    sku: 'PG-ACC-001',
  },
  {
    name: 'Logitech G502 HERO Mouse',
    description: 'Ergonomic gaming mouse with high-precision sensor and programmable controls.',
    price: 6499,
    comparePrice: 7899,
    images: ['https://images.unsplash.com/photo-1527814050087-3793815479db?w=600'],
    category: 'Accessories',
    subCategory: 'Gaming',
    brand: 'Logitech',
    countInStock: 28,
    isFeatured: true,
    rating: 4.7,
    numReviews: 53,
    tags: ['mouse', 'gaming', 'fps'],
    sku: 'PG-ACC-002',
  },

  // Accessories - Sports (2)
  {
    name: 'Cricket Batting Gloves Pair',
    description: 'Padded batting gloves with reinforced finger protection and comfort lining.',
    price: 2599,
    comparePrice: 3199,
    images: ['https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?w=600'],
    category: 'Accessories',
    subCategory: 'Sports',
    brand: 'MRF',
    countInStock: 34,
    isFeatured: true,
    rating: 4.5,
    numReviews: 22,
    tags: ['cricket', 'gloves', 'batting'],
    sku: 'PG-ACC-011',
  },
  {
    name: 'Football Shin Guard Set',
    description: 'Lightweight shin guards for training and match-level protection.',
    price: 1299,
    comparePrice: 1699,
    images: ['https://images.unsplash.com/photo-1552667466-07770ae110d0?w=600'],
    category: 'Accessories',
    subCategory: 'Sports',
    brand: 'Kipsta',
    countInStock: 58,
    isFeatured: false,
    rating: 4.2,
    numReviews: 17,
    tags: ['football', 'shin-guard', 'protection'],
    sku: 'PG-ACC-012',
  },

  // Accessories - Gym (2)
  {
    name: 'Gym Lifting Straps Pair',
    description: 'Cotton lifting straps for deadlifts and heavy pulling movements.',
    price: 799,
    comparePrice: 1099,
    images: ['https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=600'],
    category: 'Accessories',
    subCategory: 'Gym',
    brand: 'USI Universal',
    countInStock: 72,
    isFeatured: false,
    rating: 4.4,
    numReviews: 26,
    tags: ['lifting', 'straps', 'gym'],
    sku: 'PG-ACC-018',
  },
  {
    name: 'Resistance Bands Set 5 Levels',
    description: 'Portable resistance bands set for warm-up, rehab, and home workouts.',
    price: 1799,
    comparePrice: 2399,
    images: ['https://images.unsplash.com/photo-1598971639058-fab3c3109a00?w=600'],
    category: 'Accessories',
    subCategory: 'Gym',
    brand: 'Boldfit',
    countInStock: 51,
    isFeatured: true,
    rating: 4.6,
    numReviews: 34,
    tags: ['resistance-band', 'gym', 'home-workout'],
    sku: 'PG-ACC-019',
  },

  // Equipment - Sports (2)
  {
    name: 'English Willow Cricket Bat Premium',
    description: 'Balanced English willow bat with thick edges for power shots.',
    price: 14999,
    comparePrice: 18499,
    images: ['https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?w=600'],
    category: 'Equipment',
    subCategory: 'Sports',
    brand: 'SS',
    countInStock: 16,
    isFeatured: true,
    rating: 4.8,
    numReviews: 41,
    tags: ['cricket', 'bat', 'willow'],
    sku: 'PG-EQP-001',
  },
  {
    name: 'Kashmir Willow Cricket Bat',
    description: 'Durable Kashmir willow bat for club-level and beginner cricketers.',
    price: 6999,
    comparePrice: 8599,
    images: ['https://images.unsplash.com/photo-1593341646782-e0b495cff86d?w=600'],
    category: 'Equipment',
    subCategory: 'Sports',
    brand: 'SG',
    countInStock: 30,
    isFeatured: true,
    rating: 4.5,
    numReviews: 33,
    tags: ['cricket', 'bat', 'kashmir-willow'],
    sku: 'PG-EQP-002',
  },

  // Equipment - Gym (2)
  {
    name: 'Adjustable Dumbbell Pair 20kg',
    description: 'Space-saving adjustable dumbbells ideal for progressive home strength training.',
    price: 16999,
    comparePrice: 19999,
    images: ['https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=600'],
    category: 'Equipment',
    subCategory: 'Gym',
    brand: 'USI Universal',
    countInStock: 14,
    isFeatured: true,
    rating: 4.8,
    numReviews: 44,
    tags: ['dumbbell', 'strength', 'home-gym'],
    sku: 'PG-EQP-013',
  },
  {
    name: 'Olympic Barbell with Plates 50kg',
    description: 'Complete starter barbell set for compound movements and strength routines.',
    price: 21999,
    comparePrice: 25999,
    images: ['https://images.unsplash.com/photo-1517838277536-f5f99be501cd?w=600'],
    category: 'Equipment',
    subCategory: 'Gym',
    brand: 'Decathlon',
    countInStock: 10,
    isFeatured: true,
    rating: 4.7,
    numReviews: 28,
    tags: ['barbell', 'plates', 'gym-equipment'],
    sku: 'PG-EQP-014',
  },
  {
    name: 'Nova X5 Pro 5G Smartphone',
    description: 'Flagship 5G smartphone with AMOLED panel, all-day battery backup, and pro-grade camera stack for content creators and power users.',
    price: 58999,
    comparePrice: 63999,
    images: ['https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600'],
    category: 'Accessories',
    subCategory: 'Gaming',
    marketRoot: 'Electronics',
    marketChild: 'Mobiles',
    brand: 'NovaTech',
    countInStock: 22,
    isFeatured: true,
    rating: 4.8,
    numReviews: 67,
    coreFeatures: [
      '6.7-inch 120Hz AMOLED display with HDR support',
      'Snapdragon 8-series processor with 12GB RAM',
      '50MP OIS primary camera + ultra-wide + macro setup',
      '5000mAh battery with 80W fast charging',
      'Dual stereo speakers and in-display fingerprint sensor',
    ],
    availableColors: ['Midnight Black', 'Ocean Blue', 'Sunset Gold'],
    attributes: {
      storage: '256GB',
      ram: '12GB',
      network: '5G',
      battery: '5000mAh',
      warranty: '1 Year',
    },
    tags: ['smartphone', '5g', 'flagship', 'amoled'],
    sku: 'PG-ELC-001',
  },
  {
    name: 'AeroBook 14 Ryzen Laptop',
    description: 'Thin-and-light productivity laptop with Ryzen processor, fast SSD, and long battery life for office, study, and remote work.',
    price: 84999,
    comparePrice: 92999,
    images: ['https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600'],
    category: 'Accessories',
    subCategory: 'Gaming',
    marketRoot: 'Electronics',
    marketChild: 'Computers',
    brand: 'Aero',
    countInStock: 16,
    isFeatured: true,
    rating: 4.6,
    numReviews: 39,
    coreFeatures: [
      'AMD Ryzen 7 processor for multitasking workloads',
      '16GB DDR5 RAM and 512GB NVMe SSD',
      '14-inch FHD anti-glare panel',
      'Up to 11 hours battery backup',
      'Backlit keyboard and Wi-Fi 6 support',
    ],
    availableColors: ['Graphite Grey', 'Silver'],
    attributes: {
      processor: 'Ryzen 7',
      ram: '16GB',
      storage: '512GB SSD',
      display_size: '14 inch',
      warranty: '1 Year',
    },
    tags: ['laptop', 'ryzen', 'office', 'student'],
    sku: 'PG-ELC-002',
  },
  {
    name: 'Pure Valley Basmati Rice 5kg',
    description: 'Premium long-grain basmati rice with naturally rich aroma, ideal for daily meals and festive dishes.',
    price: 999,
    comparePrice: 1149,
    images: ['https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600'],
    category: 'Accessories',
    subCategory: 'Sports',
    marketRoot: 'Grocery',
    marketChild: 'Staples',
    brand: 'Pure Valley',
    countInStock: 120,
    isFeatured: false,
    rating: 4.5,
    numReviews: 58,
    coreFeatures: [
      'Aged basmati grains for better texture',
      'Naturally aromatic and low-broken ratio',
      'Suitable for biryani, pulao, and daily cooking',
      'Hygienically packed for freshness',
    ],
    availableColors: ['Natural White'],
    attributes: {
      weight: '5kg',
      pack_size: 'Family Pack',
      diet_type: 'Vegetarian',
      shelf_life: '12 months',
    },
    tags: ['rice', 'grocery', 'staples', 'kitchen'],
    sku: 'PG-GRC-001',
  },
  {
    name: 'Sparkle Cola Zero 1L (Pack of 6)',
    description: 'Refreshing zero-sugar soft drink multipack designed for family gatherings, parties, and quick chill moments.',
    price: 720,
    comparePrice: 840,
    images: ['https://images.unsplash.com/photo-1629203851122-3726ecdf080e?w=600'],
    category: 'Accessories',
    subCategory: 'Sports',
    marketRoot: 'Grocery',
    marketChild: 'Beverages',
    brand: 'Sparkle',
    countInStock: 90,
    isFeatured: false,
    rating: 4.3,
    numReviews: 41,
    coreFeatures: [
      'Zero sugar formula',
      'Six 1-liter bottles in one value pack',
      'Best served chilled',
      'Ideal for home and events',
    ],
    availableColors: ['Classic Cola'],
    attributes: {
      volume: '1L',
      pack_size: 'Pack of 6',
      sugar_type: 'Zero Sugar',
    },
    tags: ['beverage', 'cola', 'zero-sugar', 'pack'],
    sku: 'PG-GRC-002',
  },
  {
    name: 'HeatPro Digital Rice Cooker 1.8L',
    description: 'Smart electric rice cooker with automatic keep-warm mode and non-stick inner pot for convenient family cooking.',
    price: 5499,
    comparePrice: 6499,
    images: ['https://images.unsplash.com/photo-1585515656953-a03e8f548b64?w=600'],
    category: 'Equipment',
    subCategory: 'Gym',
    marketRoot: 'Home & Living',
    marketChild: 'Appliances',
    brand: 'HeatPro',
    countInStock: 34,
    isFeatured: true,
    rating: 4.6,
    numReviews: 37,
    coreFeatures: [
      '1.8L capacity suitable for medium families',
      'Digital controls with auto keep-warm function',
      'Food-grade non-stick inner pot',
      'Detachable steam vent for easy cleaning',
    ],
    availableColors: ['White', 'Red'],
    attributes: {
      material: 'ABS + Non-stick alloy',
      dimensions: '29 x 28 x 26 cm',
      color: 'White/Red',
      warranty: '1 Year',
    },
    tags: ['home-appliance', 'rice-cooker', 'kitchen'],
    sku: 'PG-HOM-001',
  },
  {
    name: 'DermaGlow Vitamin C Face Serum 30ml',
    description: 'Dermatologist-inspired brightening serum with Vitamin C and hyaluronic base to improve skin tone and hydration.',
    price: 1499,
    comparePrice: 1899,
    images: ['https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600'],
    category: 'Apparel',
    subCategory: 'Gym',
    marketRoot: 'Health & Beauty',
    marketChild: 'Skincare',
    brand: 'DermaGlow',
    countInStock: 70,
    isFeatured: true,
    rating: 4.5,
    numReviews: 52,
    coreFeatures: [
      '10% stabilized Vitamin C formula',
      'Helps reduce dullness and uneven tone',
      'Hydrating base with hyaluronic support',
      'Lightweight non-sticky finish',
    ],
    availableColors: ['Amber'],
    attributes: {
      skin_type: 'All',
      concern: 'Dullness & dark spots',
      volume: '30ml',
      shelf_life: '24 months',
    },
    tags: ['skincare', 'serum', 'vitamin-c', 'beauty'],
    sku: 'PG-HNB-001',
  },
];

const MARKETPLACE_TAXONOMY = [
  {
    name: 'Electronics',
    children: ['Mobiles', 'Computers', 'Gaming Accessories', 'Audio', 'Cameras'],
  },
  {
    name: 'Fashion',
    children: ["Men's Wear", "Women's Wear", 'Shoes', 'Bags', 'Watches'],
  },
  {
    name: 'Grocery',
    children: ['Staples', 'Beverages', 'Snacks', 'Household Supplies'],
  },
  {
    name: 'Sports & Outdoors',
    children: ['Team Sports', 'Fitness Equipment', 'Sports Accessories', 'Outdoor Gear'],
  },
  {
    name: 'Home & Living',
    children: ['Kitchen', 'Furniture', 'Home Decor', 'Appliances'],
  },
  {
    name: 'Health & Beauty',
    children: ['Skincare', 'Haircare', 'Fragrance', 'Personal Care'],
  },
  {
    name: 'Kids & Toys',
    children: ['Baby Care', 'Toys', 'School Supplies'],
  },
  {
    name: 'Automotive',
    children: ['Car Accessories', 'Bike Accessories', 'Tools'],
  },
];

const mapLegacyCategoryToMarketplace = (product) => {
  if (product.marketRoot && product.marketChild) {
    return { root: product.marketRoot, child: product.marketChild };
  }

  const legacyCategory = product.category;
  const legacySubCategory = product.subCategory;

  if (legacyCategory === 'Apparel') {
    return { root: 'Fashion', child: "Men's Wear" };
  }

  if (legacyCategory === 'Accessories' && legacySubCategory === 'Gaming') {
    return { root: 'Electronics', child: 'Gaming Accessories' };
  }

  if (legacyCategory === 'Accessories' && legacySubCategory === 'Sports') {
    return { root: 'Sports & Outdoors', child: 'Sports Accessories' };
  }

  if (legacyCategory === 'Accessories' && legacySubCategory === 'Gym') {
    return { root: 'Sports & Outdoors', child: 'Sports Accessories' };
  }

  if (legacyCategory === 'Equipment' && legacySubCategory === 'Sports') {
    return { root: 'Sports & Outdoors', child: 'Team Sports' };
  }

  if (legacyCategory === 'Equipment' && legacySubCategory === 'Gym') {
    return { root: 'Sports & Outdoors', child: 'Fitness Equipment' };
  }

  return { root: 'Sports & Outdoors', child: 'Sports Accessories' };
};

const buildSeedAttributes = (product) => {
  if (product.attributes && typeof product.attributes === 'object') {
    return product.attributes;
  }

  const attrs = {};

  if (product.category === 'Apparel') {
    attrs.gender = /leggings/i.test(product.name) ? 'Women' : 'Men';
    attrs.material = 'Polyester';
    attrs.fit = /compression/i.test(product.name) ? 'Compression' : 'Regular';
  }

  if (product.category === 'Accessories' && product.subCategory === 'Gaming') {
    attrs.connectivity = /wireless/i.test(product.name) ? 'Wireless' : 'Wired';
    attrs.platform = 'PC';
    attrs.warranty = '1 Year';
  }

  if (product.category === 'Accessories' && product.subCategory !== 'Gaming') {
    attrs.material = 'Composite';
    attrs.level = 'Intermediate';
  }

  if (product.category === 'Equipment') {
    attrs.material = /willow/i.test(product.name) ? 'Willow' : 'Steel';
    attrs.usage = product.subCategory === 'Gym' ? 'Home Gym' : 'Match';
  }

  return attrs;
};

/* SEED FUNCTION  */
const importData = async () => {
  try {
    // Clear previous data
    await Order.deleteMany();
    await Product.deleteMany();
    await Category.deleteMany();
    await User.deleteMany();
    await Vendor.deleteMany();

    // Seed marketplace category tree.
    const rootCategories = await Category.insertMany(
      MARKETPLACE_TAXONOMY.map((entry) => ({
        name: entry.name,
        slug: slugify(entry.name),
        parent: null,
        ancestors: [],
      }))
    );

    const categoryLookup = new Map();
    rootCategories.forEach((category) => {
      categoryLookup.set(category.name, category);
    });

    const childPayload = MARKETPLACE_TAXONOMY.flatMap((entry) => {
      const parent = categoryLookup.get(entry.name);
      return entry.children.map((childName) => ({
        name: childName,
        slug: slugify(childName),
        parent: parent._id,
        ancestors: [{ _id: parent._id, name: parent.name, slug: parent.slug }],
      }));
    });

    const childCategories = await Category.insertMany(childPayload);
    childCategories.forEach((category) => {
      categoryLookup.set(category.name, category);
    });
    console.log('Categories Imported!');

    // Create users
    const createdUsers = await User.insertMany(users);
    console.log('Users Imported!');

    const vendorUser = createdUsers.find((u) => u.role === 'vendor');
    if (!vendorUser) {
      console.error('Could not find a user with the "vendor" role.');
      process.exit(1);
    }

    // Assign user to vendors
    const vendorsToCreate = vendors.map((vendor) => ({
      ...vendor,
      user: vendorUser._id,
    }));

    // Create vendors
    const createdVendors = await Vendor.insertMany(vendorsToCreate);
    console.log('Vendors Imported!');

    // Update vendor user with vendor ID
    await User.findByIdAndUpdate(vendorUser._id, { vendor: createdVendors[0]._id });

    // Assign products to vendors
    const adminUser = createdUsers.find((u) => u.isAdmin);
    const garamSportsVendor = createdVendors.find(v => v.name === 'Garam Sports');
    const techZoneVendor = createdVendors.find(v => v.name === 'Tech Zone');

    const productsWithVendors = products.map((product) => {
      let vendorId;
      if (product.marketRoot === 'Electronics' || (product.category === 'Accessories' && product.subCategory === 'Gaming')) {
        vendorId = techZoneVendor._id;
      } else if (product.category === 'Apparel' || (product.category === 'Equipment' && product.subCategory === 'Sports')) {
        vendorId = garamSportsVendor._id;
      } else {
        // Default to Garam Sports for others
        vendorId = garamSportsVendor._id;
      }
      const mapped = mapLegacyCategoryToMarketplace(product);
      const rootCategory = categoryLookup.get(mapped.root);
      const childCategory = categoryLookup.get(mapped.child);

      return {
        ...product,
        user: adminUser._id, // Keep admin as the creator for now
        vendor: vendorId,
        category: rootCategory?._id,
        subCategory: childCategory?._id || null,
        attributes: buildSeedAttributes(product),
        coreFeatures: Array.isArray(product.coreFeatures) ? product.coreFeatures : [],
        availableColors: Array.isArray(product.availableColors) ? product.availableColors : [],
        slug: slugify(product.name),
      };
    });

    await Product.insertMany(productsWithVendors);
    console.log('Products Imported!');

    console.log('Data Imported Successfully!');
    process.exit();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const destroyData = async () => {
  try {
    await Order.deleteMany();
    await Product.deleteMany();
    await User.deleteMany();
    await Vendor.deleteMany();
    console.log('Data Destroyed!');
    process.exit();
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

if (process.argv[2] === '-d') {
  destroyData();
} else {
  importData();
}

