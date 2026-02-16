
import { User, connectToDatabase } from '@saitm/db';
import { comparePassword, hashPassword } from '../src/lib/auth-helpers';
import dotenv from 'dotenv';
import path from 'path';

// Load env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

async function checkLogin() {
    try {
        console.log('Connecting to DB...');
        await connectToDatabase();
        console.log('Connected to:', process.env.MONGODB_URI?.split('@')[1]); // Log masked URI host

        const mobile = '9999999999';
        const password = 'admin123';

        console.log(`Checking user: ${mobile}`);
        let user = await User.findOne({ mobile }).select('+password');

        if (!user) {
            console.log('❌ User not found. Creating new admin...');
            const hashedPassword = await hashPassword(password);
            user = await User.create({
                mobile,
                password: hashedPassword,
                name: 'Admin User',
                rollNumber: 'ADMIN001',
                role: 'admin',
                walletBalance: 1000,
                walletActive: true
            });
            console.log('Admin created.');
        } else if (!user.password) {
            console.log('❌ User found but NO PASSWORD. Updating...');
            const hashedPassword = await hashPassword(password);

            // Use findOneAndUpdate to force update
            user = await User.findOneAndUpdate(
                { mobile },
                { $set: { password: hashedPassword, role: 'admin' } },
                { new: true }
            ).select('+password');
            console.log('User password updated.');
        }

        // Re-fetch to be sure
        if (!user?.password) {
            console.error('❌ Still no password after update!');
            return;
        }

        console.log('Comparing password...');
        const isMatch = await comparePassword(password, user.password);

        if (isMatch) {
            console.log('✅ Password Match! Login should work.');
        } else {
            console.error('❌ Password Mismatch!');
            // Force reset
            console.log('Force resetting password...');
            const hashedPassword = await hashPassword(password);
            await User.findOneAndUpdate(
                { mobile },
                { $set: { password: hashedPassword } }
            );
            console.log('Password reset complete. Try logging in now.');
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        process.exit();
    }
}

checkLogin();
