const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const User = require('../models/User');
const Business = require('../models/Business');
const Listing = require('../models/Listing');
const Order = require('../models/Order');

const seedDatabase = async () => {
  try {
    const connStr = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/plenti_db';
    console.log(`Connecting to MongoDB at: ${connStr}...`);
    await mongoose.connect(connStr);
    console.log('✅ Connected to MongoDB.');

    console.log('Cleaning existing collections...');
    await User.deleteMany();
    await Business.deleteMany();
    await Listing.deleteMany();
    await Order.deleteMany();

    console.log('Creating Admin User...');
    const adminUser = await User.create({
      name: 'Plenti Admin',
      email: 'admin@plenti.com',
      password: 'password123',
      role: 'admin',
      phone: '+91 98765 00000',
      address: 'Plenti HQ, Sector 17',
      city: 'Chandigarh'
    });

    console.log('Creating Food Business Users & Store Profiles...');
    const bakeryOwner = await User.create({
      name: 'Chef Pierre',
      email: 'pierre@artisanbakery.com',
      password: 'password123',
      role: 'business',
      phone: '+91 98765 11111',
      address: 'Shop 12, Heritage Market',
      city: 'Chandigarh'
    });

    const bakery = await Business.create({
      owner: bakeryOwner._id,
      businessName: 'The Artisan Bakery & Patisserie',
      category: 'Bakery',
      email: 'contact@artisanbakery.com',
      phone: '+91 98765 11111',
      address: 'Shop 12, Heritage Market, Sector 8',
      city: 'Chandigarh',
      description: 'Artisanal sourdoughs, flaky croissants, and fresh daily pastries baked with French tradition.',
      logo: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
      operatingHours: '08:00 AM - 09:30 PM',
      pickupInstructions: 'Pick up at the bakery express takeaway counter. Show pickup code.',
      verificationStatus: 'verified',
      totalFoodRescuedKg: 285,
      totalOrdersCount: 142,
      totalEarnings: 38450,
      rating: 4.9
    });

    const cafeOwner = await User.create({
      name: 'Ananya Sharma',
      email: 'ananya@greenleafcafe.com',
      password: 'password123',
      role: 'business',
      phone: '+91 98765 22222',
      address: 'Booth 45, Inner Market',
      city: 'Chandigarh'
    });

    const cafe = await Business.create({
      owner: cafeOwner._id,
      businessName: 'Green Leaf Organic Cafe',
      category: 'Cafe',
      email: 'orders@greenleafcafe.com',
      phone: '+91 98765 22222',
      address: 'Booth 45, Inner Market, Sector 35',
      city: 'Chandigarh',
      description: 'Healthy wholesome salads, artisan sourdough sandwiches, and nutrient bowls made from locally sourced organic farms.',
      logo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400&q=80',
      operatingHours: '09:00 AM - 10:00 PM',
      pickupInstructions: 'Present pickup code at juice bar counter.',
      verificationStatus: 'verified',
      totalFoodRescuedKg: 198,
      totalOrdersCount: 96,
      totalEarnings: 27800,
      rating: 4.8
    });

    const restaurantOwner = await User.create({
      name: 'Vikram Malhotra',
      email: 'vikram@spicebox.com',
      password: 'password123',
      role: 'business',
      phone: '+91 98765 33333',
      address: 'SCO 21, Madhya Marg',
      city: 'Chandigarh'
    });

    const restaurant = await Business.create({
      owner: restaurantOwner._id,
      businessName: 'Royal Spice Kitchen',
      category: 'Restaurant',
      email: 'service@royalspice.com',
      phone: '+91 98765 33333',
      address: 'SCO 21, Madhya Marg, Sector 26',
      city: 'Chandigarh',
      description: 'Rich North Indian curries, aromatic biryanis, and tandoori specials cooked fresh daily.',
      logo: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&q=80',
      operatingHours: '12:00 PM - 11:00 PM',
      pickupInstructions: 'Show code at the front reception billing desk.',
      verificationStatus: 'verified',
      totalFoodRescuedKg: 340,
      totalOrdersCount: 168,
      totalEarnings: 49500,
      rating: 4.7
    });

    console.log('Creating Customer Users...');
    const customer1 = await User.create({
      name: 'Rohan Mehra',
      email: 'rohan@example.com',
      password: 'password123',
      role: 'customer',
      phone: '+91 99887 11223',
      address: 'Flat 402, Green Valley Apartments',
      city: 'Chandigarh',
      foodRescuedKg: 24,
      moneySaved: 3200
    });

    const customer2 = await User.create({
      name: 'Simran Kaur',
      email: 'simran@example.com',
      password: 'password123',
      role: 'customer',
      phone: '+91 99887 44556',
      address: 'House 812, Sector 22',
      city: 'Chandigarh',
      foodRescuedKg: 18,
      moneySaved: 2450
    });

    console.log('Collections reset. Zero pre-seeded food listings — businesses add their own fresh surplus listings!');
    await Listing.deleteMany();
    await Order.deleteMany();

    console.log('========================================================');
    console.log('🎉 MongoDB Seed Completed Successfully (Clean Listings Slate)!');
    console.log('========================================================');
    console.log('Demo Credentials Seeded:');
    console.log('1. Admin:    email: admin@plenti.com         password: password123');
    console.log('2. Merchant: email: pierre@artisanbakery.com  password: password123');
    console.log('3. Merchant: email: ananya@greenleafcafe.com  password: password123');
    console.log('4. Customer: email: rohan@example.com         password: password123');
    console.log('========================================================');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding Error:', error);
    process.exit(1);
  }
};

seedDatabase();
