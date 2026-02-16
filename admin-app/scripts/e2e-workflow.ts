
import { headers } from 'next/headers';

const BASE_URL = 'http://localhost:3000/api';

async function runE2E() {
    console.log('🚀 Starting E2E Workflow...');

    // --- STEP 3: LOGIN ---
    console.log('\n🔐 Converting Login...');
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            mobile: '9876543210',
            password: 'test123456'
        })
    });

    if (!loginRes.ok) {
        console.error('❌ Login failed:', await loginRes.text());
        return;
    }

    const loginData = await loginRes.json();
    console.log('✅ Login successful for:', loginData.data?.user?.name);

    // Extract cookie
    const cookies = loginRes.headers.get('set-cookie');
    if (!cookies) {
        console.error('❌ No cookies received!');
        return;
    }
    const authToken = cookies.split(';')[0]; // Simple extraction
    console.log('🍪 Auth Token captured');


    // --- STEP 4: FETCH MENU ---
    console.log('\n🍔 Fetching Menu...');
    const menuRes = await fetch(`${BASE_URL}/menu`, {
        headers: { Cookie: authToken }
    });

    if (!menuRes.ok) {
        console.error('❌ Fetch menu failed:', await menuRes.text());
        return;
    }

    const menuData = await menuRes.json();
    const items = menuData.data || [];
    if (items.length === 0) {
        console.error('❌ No menu items found!');
        return;
    }

    const selectedItem = items[0];
    console.log(`✅ Selected Item: ${selectedItem.name} (₹${selectedItem.price})`);


    // --- STEP 5: PLACE ORDER ---
    console.log('\n🛒 Placing Order...');

    // Construct order payload matches src/app/api/orders/route.ts expectations
    const orderPayload = {
        studentDetails: {
            name: loginData.data.user.name,
            mobile: loginData.data.user.mobile,
            rollNumber: loginData.data.user.rollNumber
        },
        items: [
            {
                menuItemId: selectedItem._id || selectedItem.id,
                name: selectedItem.name,
                quantity: 1,
                price: selectedItem.price,
                prepTime: selectedItem.prepTime || 10
            }
        ],
        totalAmount: selectedItem.price,
        paymentMethod: 'UPI',
        walletAmountUsed: 0,
        upiAmountUsed: selectedItem.price
    };

    const orderRes = await fetch(`${BASE_URL}/orders`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Cookie': authToken
        },
        body: JSON.stringify(orderPayload)
    });

    if (!orderRes.ok) {
        console.error('❌ Order placement failed:', await orderRes.text());
        return;
    }

    const orderData = await orderRes.json();
    const orderId = orderData.data.id || orderData.data.orderId;
    console.log('✅ Order placed successfully!');
    console.log('📦 Order ID:', orderId);
    console.log('🕒 Status:', orderData.data.status);


    // --- STEP 6: ADMIN LOGIN ---
    console.log('\n👮 Admin Login...');
    const adminLoginRes = await fetch(`${BASE_URL}/admin/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            username: 'admin',
            password: 'saitm2024' // Updated credential
        })
    });

    if (!adminLoginRes.ok) {
        console.error('❌ Admin Login failed:', await adminLoginRes.text());
        return;
    }

    const adminCookies = adminLoginRes.headers.get('set-cookie');
    if (!adminCookies) {
        console.error('❌ No admin cookies received!');
        return;
    }
    const adminToken = adminCookies.split(';')[0];
    console.log('✅ Admin Login successful');


    // --- STEP 7: ADMIN VERIFY ORDER ---
    console.log('\n📋 Admin Fetching Orders...');
    const adminOrdersRes = await fetch(`${BASE_URL}/admin/orders?active=true`, {
        headers: { Cookie: adminToken }
    });

    if (!adminOrdersRes.ok) {
        console.error('❌ Admin Fetch Orders failed:', await adminOrdersRes.text());
        return;
    }

    const adminOrdersData = await adminOrdersRes.json();
    const adminOrders = adminOrdersData.data || [];
    const foundOrder = adminOrders.find((o: any) => o.id === orderId || o.orderId === orderId);

    if (foundOrder) {
        console.log('✅ Order found in Admin Dashboard:', foundOrder.id);
    } else {
        console.error('❌ Order NOT found in Admin Dashboard');
        return;
    }


    // --- STEP 8: UPDATE STATUS ---
    console.log('\n👨‍🍳 Updating Order Status to PREPARING...');
    const updateRes = await fetch(`${BASE_URL}/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Cookie': adminToken
        },
        body: JSON.stringify({ status: 'PREPARING' })
    });

    if (!updateRes.ok) {
        console.error('❌ Update Status failed:', await updateRes.text());
        return;
    }

    const updateData = await updateRes.json();
    console.log('✅ Status updated:', updateData.data.status);


    // --- STEP 9: USER VERIFY STATUS ---
    console.log('\n👤 User Checking Status...');
    const userOrderRes = await fetch(`${BASE_URL}/orders/${orderId}`, {
        headers: { Cookie: authToken }
    });

    if (!userOrderRes.ok) {
        console.error('❌ User Fetch Order failed:', await userOrderRes.text());
        return;
    }

    const userOrderData = await userOrderRes.json();
    if (userOrderData.data.status === 'PREPARING') {
        console.log('✅ User sees correct status: PREPARING');
    } else {
        console.error('❌ User sees wrong status:', userOrderData.data.status);
    }

    console.log('\n🎉 E2E Workflow Completed Successfully!');
}

runE2E().catch(console.error);
