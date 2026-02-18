
import http from 'http';

function checkServer(port: number, name: string) {
    return new Promise<void>((resolve, reject) => {
        const req = http.get(`http://localhost:${port}`, (res) => {
            console.log(`✅ ${name} is running on port ${port} (Status: ${res.statusCode})`);
            resolve();
        });

        req.on('error', (err) => {
            console.error(`❌ ${name} is NOT running on port ${port}:`, err.message);
            reject(err);
        });

        req.end();
    });
}

async function main() {
    console.log('--- Checking Server Status ---');

    // Check Next.js app
    try {
        await checkServer(3000, 'Next.js App');
    } catch (e) {
        // failed
    }

    // Check Socket.io Server (if separate) or API
    try {
        await checkServer(3001, 'Socket.io Server');
    } catch (e) {
        // failed
    }
}

main();
