
import axios from 'axios';
import { wrapper } from 'axios-cookiejar-support';
import { CookieJar } from 'tough-cookie';

const jar = new CookieJar();
const client = wrapper(axios.create({ jar }));

async function verifyLogin() {
    try {
        console.log('Attempting login as admin...');
        const response = await client.post('http://localhost:3000/api/auth/login', {
            mobile: '9999999999',
            password: 'admin123'
        });

        console.log('Status:', response.status);
        console.log('Role:', response.data.data.user.role);

        // Check cookies
        const cookies = await jar.getCookies('http://localhost:3000');
        const authToken = cookies.find(c => c.key === 'auth_token');

        if (authToken) {
            console.log('Auth Token Cookie found.');
        } else {
            throw new Error('Auth Token Cookie NOT found!');
        }

        if (response.data.data.user.role !== 'admin') {
            throw new Error(`Role mismatch! Expected 'admin', got '${response.data.data.user.role}'`);
        }

        // Try to access protected admin route
        console.log('Accessing protected admin route...');
        try {
            const adminResponse = await client.get('http://localhost:3000/api/menu', {
                withCredentials: true // Ensure cookies are sent
            });
            console.log('Admin API Access Status:', adminResponse.status);
            if (adminResponse.status !== 200) throw new Error('Status not 200');
        } catch (err: any) {
            console.error('Admin API Access Failed:', err.response?.status);
            throw err;
        }

        console.log('VERIFICATION SUCCESS');

    } catch (error: any) {
        console.error('Login Failed:', error.message);
        process.exit(1);
    }
}

verifyLogin();
