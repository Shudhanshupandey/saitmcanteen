
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../src/models/User';

dotenv.config({ path: '.env.local' });


async function checkIndexes() {
    const uri = process.env.MONGODB_URI;
    if (!uri) return;

    try {
        await mongoose.connect(uri);
        console.log('✅ Connected');

        const indexes = await mongoose.connection.collection('users').indexes();
        console.log('Current Indexes:', JSON.stringify(indexes, null, 2));

        // Check for rogue 'phone' or 'email' index
        const rogueIndex = indexes.find((idx: any) => idx.key.phone || idx.key.email);
        if (rogueIndex) {
            console.log('⚠️ Found rogue index:', rogueIndex.name);
            await mongoose.connection.collection('users').dropIndex(rogueIndex.name as string);
            console.log('✅ Dropped rogue index');
        }

    } catch (error: any) {
        console.error('Error:', error.message);
    } finally {
        await mongoose.disconnect();
    }
}

checkIndexes();

