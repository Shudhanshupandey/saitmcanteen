
import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
if (!process.env.MONGODB_URI) {
    dotenv.config({ path: path.resolve(process.cwd(), '.env') });
}

async function check() {
    console.log('START_CHECK');
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.log('URI_MISSING');
        process.exit(1);
    }
    console.log('URI_FOUND');

    try {
        await mongoose.connect(uri);
        console.log('CONNECTED');

        const users = await mongoose.connection.db?.collection('users').countDocuments();
        const orders = await mongoose.connection.db?.collection('orders').countDocuments();

        console.log(`USERS:${users}`);
        console.log(`ORDERS:${orders}`);

        // List last 3 orders to see if they look real
        const lastOrders = await mongoose.connection.db?.collection('orders')
            .find({})
            .sort({ createdAt: -1 })
            .limit(3)
            .toArray();

        console.log('LAST_3_ORDERS:');
        console.log(JSON.stringify(lastOrders, null, 2));

        await mongoose.disconnect();
        console.log('DONE');
    } catch (e) {
        console.error('ERROR:', e);
        process.exit(1);
    }
}

check();
