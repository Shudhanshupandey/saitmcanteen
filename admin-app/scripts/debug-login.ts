
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../src/models/User';
import { comparePassword, signToken } from '../src/lib/auth-helpers';
import { connectToDatabase } from '../src/lib/mongodb';

dotenv.config({ path: '.env.local' });

async function debugLogin() {
    try {
        await connectToDatabase();
        console.log('✅ DB Connected');

        const mobile = '9876543210';
        const password = 'test123456';

        console.log(`Searching for user: ${mobile}`);
        const user = await User.findOne({ mobile }).select('+password');

        if (!user) {
            console.log('❌ User not found');
            return;
        }
        console.log('✅ User found:', user.name);

        console.log('Checking password...');
        const isMatch = await comparePassword(password, user.password || '');
        console.log('Password match result:', isMatch);

        if (isMatch) {
            const token = await signToken({ userId: user._id, mobile: user.mobile, role: 'student' });
            console.log('✅ Token generated successfully');
        } else {
            console.error('❌ Password mismatch');
        }

    } catch (error: any) {
        console.error('❌ Login Logic Error:', error.message);
        console.error(error);
    } finally {
        await mongoose.disconnect();
    }
}

debugLogin();
