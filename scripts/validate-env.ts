
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';

// Load environment variables from .env
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

async function validateEnvironment() {
    console.log('--- Environment Validation Started ---');

    // 1. Check Node.js Version
    const nodeVersion = process.version;
    console.log(`Node.js Version: ${nodeVersion}`);
    if (parseInt(nodeVersion.slice(1).split('.')[0]) < 18) {
        console.error('❌ Node.js version should be >= 18');
        process.exit(1);
    } else {
        console.log('✅ Node.js version is compatible');
    }

    // 2. Check MongoDB Connection
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
        console.error('❌ MONGODB_URI is missing in .env');
        process.exit(1);
    }
    console.log(`MongoDB URI found: ${mongoUri.replace(/:([^@]+)@/, ':****@')}`); // Hide password

    try {
        console.log('Attempting MongoDB connection...');
        await mongoose.connect(mongoUri);
        console.log('✅ MongoDB connected successfully');

        // Check if we can write to it
        const connectionState = mongoose.connection.readyState;
        if (connectionState === 1) {
            console.log('✅ MongoDB connection state is OPEN');
        } else {
            console.warn(`⚠️ MongoDB connection state is ${connectionState}`);
        }

    } catch (error) {
        console.error('❌ MongoDB connection failed:', error);
        process.exit(1);
    } finally {
        await mongoose.disconnect();
    }

    console.log('--- Environment Validation Completed ---');
}

validateEnvironment();
