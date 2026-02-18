
import mongoose from 'mongoose';
import User from '../src/models/User';
import { hashPassword } from '../src/lib/auth-helpers';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/saitm-canteen';

async function makeAdmin() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('Connected.');

        const mobile = '9999999999';
        const password = 'admin123';
        const hashedPassword = await hashPassword(password);

        let user = await User.findOne({ mobile });

        if (user) {
            console.log('User found, updating to admin...');
            user.role = 'admin';
            user.password = hashedPassword;
            user.walletBalance = 1000;
            user.walletActive = true;
            await user.save();
            console.log('User updated successfully.');
        } else {
            console.log('User not found, creating new admin...');
            user = await User.create({
                mobile,
                password: hashedPassword,
                name: 'Admin User',
                rollNumber: 'ADMIN001',
                role: 'admin',
                walletBalance: 1000,
                walletActive: true
            });
            console.log('Admin user created successfully.');
        }

        console.log(`
Admin Credentials:
Mobile: ${mobile}
Password: ${password}
        `);

        await mongoose.disconnect();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

makeAdmin();
