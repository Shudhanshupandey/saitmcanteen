/**
 * MongoDB Seed Script
 * Seeds the database with initial menu data
 * 
 * Usage: npx tsx scripts/seed-mongodb.ts
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env.local') });

// Menu item schema (inline to avoid import issues)
const MenuItemSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    prepTime: { type: Number, default: 10, min: 1 },
    category: { type: String, required: true, trim: true },
    available: { type: Boolean, default: true },
    image: { type: String, default: '' },
    recommendedWith: { type: [String], default: [] },
    popular: { type: Boolean, default: false },
}, { timestamps: true });

const MenuItem = mongoose.models.MenuItem || mongoose.model('MenuItem', MenuItemSchema);

// Initial menu data with recommendations
const MENU_DATA = [
    {
        name: 'Samosa',
        description: 'Crispy fried pastry with spiced potato filling',
        price: 15,
        prepTime: 5,
        category: 'Snacks',
        available: true,
        image: '/images/samosa.jpg',
        recommendedWith: ['Chai', 'Coffee', 'Cold Drink'],
        popular: true,
    },
    {
        name: 'Veg Sandwich',
        description: 'Fresh vegetables with cheese and chutney',
        price: 35,
        prepTime: 8,
        category: 'Snacks',
        available: true,
        image: '/images/sandwich.jpg',
        recommendedWith: ['Chai', 'Coffee', 'Cold Coffee'],
        popular: false,
    },
    {
        name: 'Masala Dosa',
        description: 'Crispy dosa with spiced potato filling and chutneys',
        price: 50,
        prepTime: 12,
        category: 'South Indian',
        available: true,
        image: '/images/dosa.jpg',
        recommendedWith: ['Coffee', 'Chai', 'Cold Coffee'],
        popular: true,
    },
    {
        name: 'Idli (2 pcs)',
        description: 'Steamed rice cakes with sambar and chutney',
        price: 30,
        prepTime: 5,
        category: 'South Indian',
        available: true,
        image: '/images/idli.jpg',
        recommendedWith: ['Coffee', 'Chai'],
        popular: false,
    },
    {
        name: 'Chole Bhature',
        description: 'Spiced chickpea curry with fried bread',
        price: 60,
        prepTime: 10,
        category: 'North Indian',
        available: true,
        image: '/images/chole-bhature.jpg',
        recommendedWith: ['Lassi', 'Mango Lassi', 'Cold Drink'],
        popular: true,
    },
    {
        name: 'Veg Thali',
        description: 'Complete meal with roti, rice, dal, sabzi, and salad',
        price: 80,
        prepTime: 15,
        category: 'Meals',
        available: true,
        image: '/images/thali.jpg',
        recommendedWith: ['Mango Lassi', 'Cold Coffee', 'Buttermilk'],
        popular: true,
    },
    {
        name: 'Paneer Butter Masala',
        description: 'Cottage cheese in rich tomato-butter gravy',
        price: 90,
        prepTime: 15,
        category: 'North Indian',
        available: true,
        image: '/images/paneer-butter.jpg',
        recommendedWith: ['Lassi', 'Cold Drink'],
        popular: false,
    },
    {
        name: 'Veg Biryani',
        description: 'Fragrant rice with mixed vegetables and spices',
        price: 70,
        prepTime: 12,
        category: 'Rice',
        available: true,
        image: '/images/biryani.jpg',
        recommendedWith: ['Raita', 'Mango Lassi', 'Cold Drink'],
        popular: true,
    },
    {
        name: 'Maggi',
        description: 'Classic instant noodles with vegetables',
        price: 30,
        prepTime: 8,
        category: 'Snacks',
        available: true,
        image: '/images/maggi.jpg',
        recommendedWith: ['Chai', 'Cold Drink'],
        popular: true,
    },
    {
        name: 'Chai',
        description: 'Hot Indian spiced tea',
        price: 10,
        prepTime: 3,
        category: 'Beverages',
        available: true,
        image: '/images/chai.jpg',
        recommendedWith: ['Samosa', 'Veg Sandwich', 'Maggi'],
        popular: true,
    },
    {
        name: 'Coffee',
        description: 'Fresh brewed hot coffee',
        price: 15,
        prepTime: 3,
        category: 'Beverages',
        available: true,
        image: '/images/coffee.jpg',
        recommendedWith: ['Veg Sandwich', 'Samosa', 'Maggi'],
        popular: true,
    },
    {
        name: 'Cold Coffee',
        description: 'Chilled coffee with ice cream',
        price: 40,
        prepTime: 5,
        category: 'Beverages',
        available: true,
        image: '/images/cold-coffee.jpg',
        recommendedWith: ['Veg Sandwich', 'Samosa'],
        popular: false,
    },
    {
        name: 'Mango Lassi',
        description: 'Creamy yogurt drink with mango pulp',
        price: 35,
        prepTime: 5,
        category: 'Beverages',
        available: true,
        image: '/images/lassi.jpg',
        recommendedWith: ['Samosa', 'Veg Sandwich'],
        popular: false,
    },
    {
        name: 'Pav Bhaji',
        description: 'Spiced vegetable mash with buttered bread rolls',
        price: 50,
        prepTime: 10,
        category: 'Street Food',
        available: true,
        image: '/images/pav-bhaji.jpg',
        recommendedWith: ['Mango Lassi', 'Cold Drink', 'Chai'],
        popular: true,
    },
    {
        name: 'Aloo Paratha',
        description: 'Stuffed potato bread with butter and curd',
        price: 40,
        prepTime: 10,
        category: 'North Indian',
        available: true,
        image: '/images/paratha.jpg',
        recommendedWith: ['Chai', 'Lassi', 'Buttermilk'],
        popular: false,
    },
    {
        name: 'Raita',
        description: 'Yogurt with cucumber and spices',
        price: 20,
        prepTime: 2,
        category: 'Sides',
        available: true,
        image: '/images/raita.jpg',
        recommendedWith: [],
        popular: false,
    },
];

async function seedDatabase() {
    const MONGODB_URI = process.env.MONGODB_URI;

    if (!MONGODB_URI) {
        console.error('❌ MONGODB_URI not found in environment variables');
        console.log('Please add MONGODB_URI to your .env.local file');
        process.exit(1);
    }

    try {
        console.log('🔄 Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Check if menu already has data
        const existingCount = await MenuItem.countDocuments();

        if (existingCount > 0) {
            console.log(`⚠️  Menu already has ${existingCount} items`);
            const readline = await import('readline');
            const rl = readline.createInterface({
                input: process.stdin,
                output: process.stdout,
            });

            const answer = await new Promise<string>((resolve) => {
                rl.question('Do you want to delete existing data and re-seed? (yes/no): ', resolve);
            });
            rl.close();

            if (answer.toLowerCase() !== 'yes') {
                console.log('🚫 Seed cancelled');
                await mongoose.disconnect();
                process.exit(0);
            }

            // Delete existing data
            await MenuItem.deleteMany({});
            console.log('🗑️  Deleted existing menu items');
        }

        // Insert menu data
        console.log('📝 Inserting menu items...');
        const result = await MenuItem.insertMany(MENU_DATA);
        console.log(`✅ Successfully inserted ${result.length} menu items`);

        // Display inserted items
        console.log('\n📋 Menu Items:');
        result.forEach((item, index) => {
            console.log(`   ${index + 1}. ${item.name} - ₹${item.price} (${item.category})`);
        });

        await mongoose.disconnect();
        console.log('\n✅ Database seeded successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        await mongoose.disconnect();
        process.exit(1);
    }
}

seedDatabase();
