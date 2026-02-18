
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { connectToDatabase } from '../src/lib/mongodb';
import { getAdminActiveOrders, getOrdersByStatus } from '../src/lib/db';
import { Order } from '../src/models';
import * as fs from 'fs';

async function debug() {
    await connectToDatabase();
    console.log('Connected to DB');

    const result = {
        count: 0,
        sampleOrder: null as any,
        adminOrdersCount: 0,
        libOrdersCount: 0,
        error: null as string | null
    };

    try {
        // 1. Check total orders count directly via Mongoose
        const count = await Order.countDocuments({});
        result.count = count;
        console.log(`Total Order documents in DB: ${count}`);

        if (count > 0) {
            const allOrders = await Order.find({}).sort({ createdAt: -1 }).limit(1).lean();
            result.sampleOrder = allOrders[0];
            console.log('Sample Order found');
        }

        // 2. Test getAdminActiveOrders
        console.log('Testing getAdminActiveOrders()...');
        const adminOrders = await getAdminActiveOrders();
        result.adminOrdersCount = adminOrders.length;
        console.log(`getAdminActiveOrders returned: ${adminOrders.length} orders`);

        // 3. Testing getOrdersByStatus
        console.log('Testing getOrdersByStatus()...');
        const allOrdersViaLib = await getOrdersByStatus();
        result.libOrdersCount = allOrdersViaLib.length;
        console.log(`getOrdersByStatus returned: ${allOrdersViaLib.length} orders`);

    } catch (err: any) {
        console.error('Error:', err);
        result.error = err.message || String(err);
    }

    try {
        fs.writeFileSync('debug_result.json', JSON.stringify(result, null, 2));
        console.log('Wrote results to debug_result.json');
    } catch (writeErr) {
        console.error('Error writing JSON:', writeErr);
    }

    process.exit(0);
}

debug();
