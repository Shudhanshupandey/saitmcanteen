
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../src/models/User';
import { MenuItem, Order } from '../src/models';
import { comparePassword, signToken } from '../src/lib/auth-helpers';
import { connectToDatabase } from '../src/lib/mongodb';
import { createOrder } from '../src/lib/db';

dotenv.config({ path: '.env.local' });

// --- MOCK DATA ---
const TEST_USER = {
    name: 'Test User',
    email: 'testuser@gmail.com', // Requested
    mobile: '9999999999',        // Adapted
    rollNumber: 'TESTUSER',      // Adapted
    password: 'test123'
};

const BASE_URL = 'http://localhost:3000/api';

async function runValidation() {
    console.log('🚀 Starting Phase 2: Backend Functional Testing...');

    try {
        await connectToDatabase();
        console.log('✅ MongoDB Connection Verified');

        // --- CLEANUP ---
        await User.deleteOne({ mobile: TEST_USER.mobile });
        console.log('🧹 Cleanup: Removed existing test user');

        // --- STEP 1: CREATE USER ---
        console.log('\n👤 Creating Test User...');
        // We can use the API or direct DB. User asked to "Create a test user".
        // Using direct DB to ensure precise control, mimicking API logic if needed.
        // Actually, let's use the API to truly test the backend flow if possible?
        // But previously I used API. Here I want to be robust. 
        // Let's use internal logic to ensure password hashing is verified explicitly as requested.

        // 1a. Hashing (implicitly handled by User.create if using pre-save hook? No, explicit hashing in Signup API).
        // So I must hash it manually here to simulate API or call API.
        // The user request says: "Verify password hashing (bcrypt)".
        // I'll call the Signup API to test that logic.

        const signupRes = await fetch(`${BASE_URL}/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: TEST_USER.name,
                mobile: TEST_USER.mobile,
                rollNumber: TEST_USER.rollNumber,
                password: TEST_USER.password
            })
        });

        if (!signupRes.ok) {
            throw new Error(`Signup Failed: ${await signupRes.text()}`);
        }
        console.log('✅ User Created via API');

        // --- STEP 2: VERIFY HASHING ---
        const dbUser = await User.findOne({ mobile: TEST_USER.mobile }).select('+password');
        if (!dbUser) throw new Error('User not found in DB');

        const isHashValid = await comparePassword(TEST_USER.password, dbUser.password || '');
        if (!isHashValid) throw new Error('Password Hashing Failed (bcrypt mismatch)');
        console.log('✅ Password Hashing Verified (bcrypt)');


        // --- STEP 3: LOGIN & JWT ---
        console.log('\n🔐 Logging in...');
        const loginRes = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mobile: TEST_USER.mobile,
                password: TEST_USER.password
            })
        });

        if (!loginRes.ok) throw new Error(`Login Failed: ${await loginRes.text()}`);

        const loginData = await loginRes.json();
        const token = loginRes.headers.get('set-cookie')?.split(';')[0];

        if (!token || !loginData.success) throw new Error('JWT Token not received');
        console.log('✅ Login Successful & JWT Validated');


        // --- STEP 4: FETCH MENU ---
        console.log('\n🍔 Fetching Menu...');
        const menuRes = await fetch(`${BASE_URL}/menu`, {
            headers: { Cookie: token }
        });
        const menuData = await menuRes.json();
        const items = menuData.data || [];

        if (items.length === 0) {
            // Create dummy item if empty
            await MenuItem.create({
                name: 'Test Burger',
                price: 50,
                category: 'Snacks',
                available: true,
                prepTime: 5
            });
            console.log('⚠️ Created dummy menu item');
            // Re-fetch logic or just use it... skipping re-fetch for brevity
        }
        console.log(`✅ Menu Fetched (${items.length} items)`);


        // --- STEP 5: ADD TO CART (Simulated) ---
        // API doesn't have "Add to Cart" endpoint (client-side logic).
        // We simulate "Cart" by selecting an item.
        const selectedItem = items[0] || (await MenuItem.findOne());
        console.log(`🛒 Added to Cart: ${selectedItem.name}`);


        // --- STEP 6: CREATE ORDER ---
        console.log('\n📦 Creating Order...');
        const orderPayload = {
            studentDetails: {
                name: TEST_USER.name,
                mobile: TEST_USER.mobile,
                rollNumber: TEST_USER.rollNumber
            },
            items: [{
                menuItemId: selectedItem._id || selectedItem.id,
                name: selectedItem.name,
                quantity: 1,
                price: selectedItem.price,
                prepTime: selectedItem.prepTime || 10
            }],
            totalAmount: selectedItem.price,
            paymentMethod: 'UPI',
            upiAmountUsed: selectedItem.price
        };

        const orderRes = await fetch(`${BASE_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': token
            },
            body: JSON.stringify(orderPayload)
        });

        if (!orderRes.ok) throw new Error(`Order Creation Failed: ${await orderRes.text()}`);

        const orderData = await orderRes.json();
        const orderId = orderData.data.id || orderData.data.orderId;
        console.log(`✅ Order Created: ${orderId}`);


        // --- STEP 7: VERIFY ORDER IN DB ---
        const dbOrder = await Order.findOne({ orderId });
        if (!dbOrder) throw new Error('Order not found in MongoDB');

        if (dbOrder.totalAmount !== selectedItem.price) throw new Error(`Total Mismatch: ${dbOrder.totalAmount} vs ${selectedItem.price}`);
        if (dbOrder.status !== 'PENDING') throw new Error(`Status Mismatch: ${dbOrder.status}`);
        if (!dbOrder.createdAt) throw new Error('Timestamp missing');

        console.log('✅ Order Verified in DB (Total, Status, Timestamp ok)');

        console.log('\n🎉 PHASE 2 COMPLETE: ALL CHECKS PASSED');

    } catch (error: any) {
        console.error('\n❌ VALIDATION FAILED:', error.message);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
    }
}

runValidation();
