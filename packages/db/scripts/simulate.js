
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') }); // Assuming .env is in root or packages/db/.env
// references .env in packages/db if it exists there, or loop up
require('dotenv').config();

console.log('CWD:', process.cwd());
const { connectToDatabase, Order, User, MenuItem } = require('../dist/index.js');
const mongoose = require('mongoose');

async function simulate() {
    console.log('Starting simulation...');
    await connectToDatabase();

    // Get a user or create one
    let user = await User.findOne({ role: 'student' });
    if (!user) {
        user = await User.create({
            name: 'Test Student',
            mobile: '9999999999',
            rollNumber: 'TEST1234',
            password: 'password',
            role: 'student',
            walletBalance: 5000
        });
        console.log('Created test user:', user.name);
    } else {
        console.log('Using existing user:', user.name);
    }

    // Get menu items
    const items = await MenuItem.find({ available: true }).limit(5);
    if (items.length === 0) {
        // Create dummy item if none
        const newItem = await MenuItem.create({
            name: 'Test Burger',
            price: 50,
            category: 'Snacks',
            available: true
        });
        items.push(newItem);
        console.log('Created dummy menu item');
    }

    // Create 10 orders with different statuses
    const statuses = ['NEW', 'COOKING', 'READY', 'COMPLETED', 'CANCELLED'];

    for (let i = 0; i < 10; i++) {
        const item = items[Math.floor(Math.random() * items.length)];
        const quantity = Math.floor(Math.random() * 3) + 1;
        const totalAmount = item.price * quantity;
        const status = statuses[i % statuses.length];

        const order = await Order.create({
            userId: user._id,
            items: [{
                menuItemId: item._id,
                name: item.name,
                price: item.price,
                quantity: quantity
            }],
            totalAmount,
            paymentMethod: 'WALLET',
            paymentStatus: 'COMPLETED',
            status: status,
            studentDetails: {
                name: user.name,
                mobile: user.mobile,
                rollNumber: user.rollNumber
            },
            createdAt: new Date()
        });

        console.log(`Created order ${order._id} with status ${status}`);
    }

    console.log('Simulation complete.');
    process.exit(0);
}

simulate().catch(console.error);
