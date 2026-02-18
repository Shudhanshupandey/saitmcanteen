
import http from 'http';
import fs from 'fs';
import path from 'path';

const LOG_FILE = path.resolve(process.cwd(), 'test-results.log');

function log(message: string) {
    console.log(message);
    fs.appendFileSync(LOG_FILE, message + '\n');
}

// Helper for HTTP requests
function request(method: string, path: string, body?: any, headers: any = {}): Promise<{ status: number, data: any, headers: any }> {
    return new Promise((resolve, reject) => {
        const options = {

            hostname: 'localhost',

            port: 3000,
            path: '/api' + path,
            method: method,
            headers: {
                'Content-Type': 'application/json',
                ...headers
            }
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                try {
                    const parsed = data ? JSON.parse(data) : {};
                    resolve({ status: res.statusCode || 0, data: parsed, headers: res.headers });
                } catch (e) {
                    resolve({ status: res.statusCode || 0, data: { raw: data }, headers: res.headers });
                }
            });
        });

        req.on('error', (e) => {
            reject(e);
        });

        if (body) {
            req.write(JSON.stringify(body));
        }
        req.end();
    });
}

const TEST_USER = {
    name: 'Test User',
    mobile: '9999999999',
    rollNumber: 'TEST12345',
    password: 'test123'
};

let authToken = '';
let menuItems: any[] = [];

async function runTests() {
    log('--- Starting Backend Functional Tests (Native HTTP) ---');

    try {
        // 1. Signup
        log('\n1. Testing Signup...');
        const signupRes = await request('POST', '/auth/signup', TEST_USER);
        log(`Status: ${signupRes.status} ${signupRes.data.success ? '✅' : '⚠️ ' + (signupRes.data.error || JSON.stringify(signupRes.data))}`);

        // 2. Login
        log('\n2. Testing Login...');
        const loginRes = await request('POST', '/auth/login', { mobile: TEST_USER.mobile, password: TEST_USER.password });

        if (loginRes.status === 200 && loginRes.data.success) {
            log('✅ Login Success');
            // Extract cookie
            const cookieHeader = loginRes.headers['set-cookie'];
            if (cookieHeader) {
                // handle array or string
                authToken = Array.isArray(cookieHeader) ? cookieHeader[0].split(';')[0] : cookieHeader.split(';')[0];
                log('Token cookie received');
            } else {
                log('⚠️ No Set-Cookie header received.');
            }
        } else {
            log('❌ Login Failed: ' + JSON.stringify(loginRes.data));
            process.exit(1);
        }

        // 3. Fetch Menu
        log('\n3. Fetching Menu...');
        const menuRes = await request('GET', '/menu');
        if (menuRes.status === 200 && menuRes.data.success) {
            menuItems = menuRes.data.data || [];
            log(`✅ Fetched ${menuItems.length} menu items`);
        } else {
            log('❌ Failed to fetch menu: ' + JSON.stringify(menuRes.data));
            // use dummy
            menuItems = [{ id: 'dummy', name: 'Dummmmy', price: 100 }];
        }

        if (menuItems.length === 0) {
            throw new Error('No menu items available');
        }

        // 4. Create Order
        log('\n4. Creating Order...');
        const targetItem = menuItems[0];
        const orderPayload = {
            studentDetails: {
                name: TEST_USER.name,
                mobile: TEST_USER.mobile,
                rollNumber: TEST_USER.rollNumber
            },
            items: [
                {
                    menuItemId: targetItem._id || targetItem.id,
                    name: targetItem.name,
                    quantity: 1,
                    price: targetItem.price,
                    prepTime: targetItem.prepTime || 15
                }
            ],
            totalAmount: targetItem.price,
            paymentMethod: 'UPI'
        };

        const orderRes = await request('POST', '/orders', orderPayload, {
            'Cookie': authToken
        });

        if (orderRes.status === 200 && orderRes.data.success) {
            log('✅ Order Created Successfully! ID: ' + (orderRes.data.data.id || orderRes.data.data.orderId));
            log('Order Details: ' + JSON.stringify(orderRes.data.data, null, 2));
        } else {
            log('❌ Order Creation Failed: ' + JSON.stringify(orderRes.data));
            process.exit(1);
        }

        log('\n--- All Tests Passed ✅ ---');

    } catch (error) {
        log(`\n❌ Test Suite Failed: ${error instanceof Error ? error.message : String(error)}`);
        if (error instanceof Error && error.stack) {
            log(error.stack);
        }
        process.exit(1);
    }
}

// Clear log
fs.writeFileSync(LOG_FILE, '');
runTests();
