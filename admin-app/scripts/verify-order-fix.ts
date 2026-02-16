// Scripts to verify fixes
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import { getUserOrders, createOrder } from '../src/lib/db';
import { OrderItem, StudentDetails } from '../src/types';

async function verifyOrderFlow() {
    console.log('--- Starting Verification ---');

    // 1. Mock Data
    // Use a valid 24-char hex string for ObjectId
    const userId = '507f1f77bcf86cd799439011';
    const studentDetails: StudentDetails = {
        name: 'Test Student',
        mobile: '9876543210',
        rollNumber: 'TEST001'
    };
    const items: OrderItem[] = [{
        menuItemId: 'ITEM001',
        name: 'Test Setup Item',
        price: 10,
        quantity: 1,
        prepTime: 5
    }];

    console.log('1. Creating Mock Order...');
    const order = await createOrder(
        userId,
        studentDetails,
        items,
        10,
        new Date().toISOString(),
        'UPI',
        0,
        10
    );

    if (!order) {
        console.error('❌ Failed to create order');
        return;
    }
    console.log('✅ Order Created:', order.id);

    // 2. Test getUserOrders
    console.log('\n2. Testing GET User Orders...');
    const userOrders = await getUserOrders(userId);
    const found = userOrders.find(o => o.id === order.id);

    if (found) {
        console.log('✅ Found order in user list');
        console.log(`   - ID: ${found.id}`);
        console.log(`   - Status: ${found.status}`);
        console.log(`   - Total: ${found.totalAmount}`);
    } else {
        console.error('❌ Order NOT found in user list');
        console.log('   User Orders:', JSON.stringify(userOrders, null, 2));
    }

    console.log('\n--- Verification Complete ---');
}

verifyOrderFlow().catch(console.error);
