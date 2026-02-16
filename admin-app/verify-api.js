
const fetch = require('node-fetch'); // Assuming node-fetch is available, or use built-in fetch in Node 18+

async function verify() {
    const baseUrl = 'http://localhost:3000';

    console.log('Verifying API Security...\n');

    // 1. Test Public Menu (GET)
    try {
        const res = await fetch(`${baseUrl}/api/menu`);
        console.log(`GET /api/menu: ${res.status} ${res.status === 200 ? '✅ OK' : '❌ FAIL'}`);
    } catch (e) { console.error('GET /api/menu failed', e.message); }

    // 2. Test Protected Menu (POST) - Should fail without token
    try {
        const res = await fetch(`${baseUrl}/api/menu`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: 'Test', price: 100, category: 'Snacks' })
        });
        console.log(`POST /api/menu (No Token): ${res.status} ${res.status === 401 ? '✅ BLOCKED' : '❌ FAIL (Expected 401)'}`);
    } catch (e) { console.error('POST /api/menu failed', e.message); }

    // 3. Test Admin Route (GET /admin) - Should redirect or be protected
    try {
        const res = await fetch(`${baseUrl}/admin`, { redirect: 'manual' });
        console.log(`GET /admin (No Token): ${res.status} ${res.status === 307 || res.status === 302 || res.status === 401 ? '✅ REDIRECTED/BLOCKED' : '❌ FAIL (' + res.status + ')'}`);
        if (res.status === 307 || res.status === 302) {
            console.log(`   Redirected to: ${res.headers.get('location')}`);
        }
    } catch (e) { console.error('GET /admin failed', e.message); }
}

verify();
