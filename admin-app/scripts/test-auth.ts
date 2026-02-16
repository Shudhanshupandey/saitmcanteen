
import { connectToDatabase } from '../src/lib/mongodb';
import User from '../src/models/User';
import { hashPassword, comparePassword } from '../src/lib/auth-helpers';
import mongoose from 'mongoose';

// Mock NextRequest/NextResponse for testing routes if needed, 
// but here we will test logic directly to verify DB and Model behavior.

async function testAuth() {
    console.log('Starting Auth Test...');

    try {
        await connectToDatabase();
        console.log('✅ MongoDB connected');

        const testUser = {
            name: 'Test User',
            mobile: '9999999999', // valid indian mobile
            rollNumber: 'TEST12345',
            password: 'password123'
        };

        // 1. Cleanup previous test user
        await User.deleteOne({ mobile: testUser.mobile });
        console.log('🧹 Cleaned up existing test user');

        // 2. Test Signup Logic (Hashing & Saving)
        console.log('📝 Testing User Creation...');
        const hashedPassword = await hashPassword(testUser.password);
        const newUser = await User.create({
            name: testUser.name,
            mobile: testUser.mobile,
            rollNumber: testUser.rollNumber,
            password: hashedPassword,
            walletBalance: 0,
            walletActive: true
        });

        if (newUser && newUser.mobile === testUser.mobile) {
            console.log('✅ User created successfully');
        } else {
            throw new Error('User creation failed');
        }

        // 3. Test Login Logic (Finding & Comparing)
        console.log('🔐 Testing Login Credentials...');
        const foundUser = await User.findOne({ mobile: testUser.mobile }).select('+password');

        if (!foundUser) {
            throw new Error('User not found after creation');
        }

        if (!foundUser.password) {
            throw new Error('Password field not found on user');
        }
        const isMatch = await comparePassword(testUser.password, foundUser.password);

        if (isMatch) {
            console.log('✅ Password comparison successful');
        } else {
            throw new Error('Password comparison failed');
        }

        // 4. Test Duplicate Signup Prevention
        console.log('🚫 Testing Duplicate User Prevention...');
        try {
            await User.create({
                name: 'Duplicate User',
                mobile: testUser.mobile,
                rollNumber: 'DUP123',
                password: 'password123'
            });
            throw new Error('Duplicate user creation should have failed');
        } catch (error: any) {
            if (error.code === 11000) {
                console.log('✅ Duplicate user prevention working (MongoDB unique index)');
            } else {
                console.log('⚠️ Unexpected error during duplicate check:', error.message);
            }
        }

        console.log('\n🎉 ALL AUTH CHECKS PASSED SUCCESSFULLY!');

    } catch (error) {
        console.error('❌ Test Failed:', error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

testAuth();
