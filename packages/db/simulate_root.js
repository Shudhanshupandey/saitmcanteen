
const path = require('path');
// Point to admin-app/.env from packages/db/simulate_root.js
require('dotenv').config({ path: path.join(__dirname, '../../admin-app/.env') });

console.log('CWD:', process.cwd());
console.log('MONGODB_URI:', process.env.MONGODB_URI ? 'Defined' : 'Undefined');

const { connectToDatabase, Order, User, MenuItem, getDashboardStats, getUserAnalytics, getFinancialStats } = require('./dist/index.js');
const mongoose = require('mongoose');

async function simulate() {
    console.log('Starting simulation...');
    if (!process.env.MONGODB_URI) {
        console.error('MONGODB_URI not found in env!');
        process.exit(1);
    }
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
    let items = await MenuItem.find({ available: true }).limit(5);
    if (items.length === 0) {
        const newItem = await MenuItem.create({
            name: 'Test Burger',
            price: 50,
            category: 'Snacks',
            available: true
        });
        items = [newItem];
        console.log('Created dummy menu item');
    }

    // Create 10 orders
    const statuses = ['NEW', 'COOKING', 'READY', 'COMPLETED', 'CANCELLED'];

    console.log('Creating 10 orders...');
    for (let i = 0; i < 10; i++) {
        const item = items[Math.floor(Math.random() * items.length)];
        const quantity = Math.floor(Math.random() * 3) + 1;
        const totalAmount = item.price * quantity;
        const status = statuses[i % statuses.length];

        const prepTime = 15;
        const estimatedReadyAt = new Date(Date.now() + prepTime * 60000);

        await Order.create({
            orderId: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userId: user._id,
            items: [{
                menuItemId: item._id,
                name: item.name,
                price: item.price,
                quantity: quantity,
                prepTime: 10 // item specific prep time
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
            createdAt: new Date(),
            estimatedReadyAt: estimatedReadyAt,
            preparationTime: prepTime
        });
    }
    console.log('Orders created.');

    // Verify Analytics
    console.log('\n--- Verifying Analytics ---');

    try {
        const dashboardStats = await getDashboardStats();
        console.log('Dashboard Stats:', JSON.stringify(dashboardStats, null, 2));

        const userAnalytics = await getUserAnalytics();
        console.log('User Analytics (Overview):', {
            totalUsers: userAnalytics.totalUsers,
            activeUsers: userAnalytics.activeUsers,
            topSpendersCount: userAnalytics.topSpenders.length
        });

        const financialStats = await getFinancialStats();
        console.log('Financial Stats:', JSON.stringify(financialStats, null, 2));

    } catch (error) {
        console.error('Analytics Verification Failed:', error);
    }

    console.log('Simulation complete.');
    process.exit(0);
}

simulate().catch(console.error);
