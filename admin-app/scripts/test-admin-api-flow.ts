
import { headers } from 'next/headers';

async function testAdminFlow() {
    const baseUrl = 'http://localhost:3000';
    console.log(`Testing Admin Flow against ${baseUrl}...`);

    try {
        // 1. Login
        console.log('1. Attempting Admin Login...');
        const loginRes = await fetch(`${baseUrl}/api/admin/auth`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: 'admin',
                password: 'saitm_admin_2024' // Correct password from .env.local
            })
        });

        console.log(`Login Status: ${loginRes.status}`);
        if (!loginRes.ok) {
            console.error('Login failed:', await loginRes.text());
            return;
        }

        const loginData = await loginRes.json();
        console.log('Login Data:', JSON.stringify(loginData));

        // Get cookies
        const setCookie = loginRes.headers.get('set-cookie');
        console.log('Set-Cookie Header:', setCookie);

        if (!setCookie) {
            console.error('No cookie received!');
            return;
        }

        // Extract token (simplistic)
        const tokenMatch = setCookie.match(/admin_token=([^;]+)/);
        const cookieStr = tokenMatch ? `admin_token=${tokenMatch[1]}` : setCookie;

        console.log(`Using Cookie: ${cookieStr.substring(0, 20)}...`);

        // 2. Fetch Orders
        console.log('\n2. Fetching Active Orders...');
        const ordersRes = await fetch(`${baseUrl}/api/admin/orders?active=true`, {
            headers: {
                'Cookie': cookieStr
            }
        });

        console.log(`Orders Status: ${ordersRes.status}`);
        const text = await ordersRes.text();

        if (!ordersRes.ok) {
            console.error('Orders Fetch Failed:', text);
            return;
        }

        try {
            const data = JSON.parse(text);
            if (data.success) {
                console.log(`Success! Found ${data.data.length} orders.`);
                if (data.data.length > 0) {
                    console.log('Sample Order ID:', data.data[0].id);
                } else {
                    console.log('No orders returned in data array.');
                }
            } else {
                console.error('API returned success: false', data);
            }
        } catch (e) {
            console.error('Failed to parse JSON:', text);
        }

    } catch (err) {
        console.error('Network/Script Error:', err);
    }
}

testAdminFlow();
