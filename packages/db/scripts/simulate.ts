
import { connectToDatabase, Order, User, MenuItem } from '../src';
import mongoose from 'mongoose';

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
    }

    // Get menu items
    const items = await MenuItem.find({ available: true }).limit(5);
    if (items.length === 0) {
        console.log('No menu items found. Please seed menu first.');
        process.exit(1);
    }

    // Create 10 orders with different statuses
    const statuses = ['NEW', 'COOKING', 'READY', 'COMPLETED', 'CANCELLED'];

    for (let i = 0; i < 10; i++) {
        const item = items[Math.floor(Math.random() * items.length)];
        const quantity = Math.floor(Math.random() * 3) + 1;
        const totalAmount = item.price * quantity;
        const status = statuses[i % statuses.length]; // Cycle through statuses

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
            paymentStatus: 'COMPLETED', // Assume wallet payment
            status: status,
            studentDetails: {
                name: user.name,
                mobile: user.mobile,
                rollNumber: user.rollNumber
            },
            createdAt: new Date(Date.now() - Math.floor(Math.random() * 86400000)) // Random time in last 24h
        });

        console.log(`Created order ${order.id} with status ${status}`);
    }

    console.log('Simulation complete.');
    process.exit(0);
}

simulate().catch(console.error);
