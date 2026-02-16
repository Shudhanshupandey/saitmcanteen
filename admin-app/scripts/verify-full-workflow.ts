
import { headers } from 'next/headers';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function verifyFullWorkflow() {
    const baseUrl = 'http://localhost:3000';
    console.log(`Starting Full Workflow Verification against ${baseUrl}...`);

    try {
        // 1. Register/Login User
        const randomStr = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        const mobile = `9${randomStr}54321`; // 1+4+5 = 10 digits
        const password = 'testpassword';
        const name = `Test Student ${randomStr}`;
        const rollNumber = `TEST${randomStr}`;

        console.log('\n--- 1. Authenticating User ---');
        // Try Login first
        let loginRes = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mobile, password })
        });

        if (loginRes.status === 404 || loginRes.status === 401) {
            console.log('User not found or unauth, attempting signup...');
            const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mobile, password, name, rollNumber })
            });
            console.log('Signup Status:', signupRes.status);

            // Login again
            loginRes = await fetch(`${baseUrl}/api/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mobile, password })
            });
        }

        if (!loginRes.ok) {
            console.error('Login Failed:', await loginRes.text());
            return;
        }

        const loginData = await loginRes.json();
        const setCookie = loginRes.headers.get('set-cookie');

        // Extract auth token
        const tokenMatch = setCookie?.match(/auth_token=([^;]+)/);
        const authToken = tokenMatch ? tokenMatch[1] : '';
        const cookieHeader = `auth_token=${authToken}`;

        console.log('Logged in. Token acquired.');

        // 2. Place Order via API
        console.log('\n--- 2. Placing Order ---');
        const orderPayload = {
            studentDetails: { name, mobile, rollNumber },
            items: [{ menuItemId: 'ITEM001', name: 'Samosa', quantity: 2, price: 15, prepTime: 5 }],
            totalAmount: 30,
            paymentMethod: 'UPI',
            walletAmountUsed: 0,
            upiAmountUsed: 30
        };

        const createRes = await fetch(`${baseUrl}/api/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': cookieHeader
            },
            body: JSON.stringify(orderPayload)
        });

        if (!createRes.ok) {
            console.error('Order Creation Failed:', await createRes.text());
            return;
        }

        const orderData = await createRes.json();
        const orderId = orderData.data.id; // API returns 'id' mapped from 'orderId'
        console.log(`Order Placed! ID: ${orderId}`);

        // 3. Verify Order History
        console.log('\n--- 3. Verifying Order History ---');
        const historyRes = await fetch(`${baseUrl}/api/orders/user`, {
            headers: { 'Cookie': cookieHeader }
        });
        const historyData = await historyRes.json();

        if (historyData.success && historyData.data.find((o: any) => o.id === orderId)) {
            console.log('✅ Order found in User History!');
        } else {
            console.error('❌ Order NOT found in User History!', historyData.data.map((o: any) => o.id));
        }

        // 4. Verify Track Order
        console.log('\n--- 4. Verifying Track Order ---');
        const trackRes = await fetch(`${baseUrl}/api/orders/${orderId}`, {
            headers: { 'Cookie': cookieHeader }
        });
        const trackData = await trackRes.json();

        if (trackData.success && trackData.data.id === orderId) {
            console.log('✅ Order found in Tracking API!');
        } else {
            console.error('❌ Tracking API failed!', trackData);
        }

        // 5. Verify Admin Visibility
        console.log('\n--- 5. Verifying Admin Visibility ---');
        // We need admin token, but let's just attempt to fetch active orders if possible or assume manual verify.
        // Or use admin credentials from env if available in script context.

        const adminRes = await fetch(`${baseUrl}/api/admin/auth`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'admin', password: process.env.ADMIN_PASSWORD || 'saitm_admin_2024' })
        });

        if (adminRes.ok) {
            const adminCookie = adminRes.headers.get('set-cookie');
            const adminOrderRes = await fetch(`${baseUrl}/api/admin/orders?active=true`, {
                headers: { 'Cookie': adminCookie || '' }
            });
            const adminData = await adminOrderRes.json();

            if (adminData.success && adminData.data.find((o: any) => o.id === orderId)) {
                console.log('✅ Order visible in Admin Panel!');
            } else {
                console.error('❌ Order NOT visible to Admin!');
            }
        } else {
            console.log('Skipping Admin check (Login failed/Env missing)');
        }

    } catch (e) {
        console.error('Workflow Error:', e);
    }
}

verifyFullWorkflow();
