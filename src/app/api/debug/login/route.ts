
import { NextRequest, NextResponse } from 'next/server';
import User from '@/models/User';
import { connectToDatabase } from '@/lib/mongodb';
import { comparePassword, signToken } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
    console.log('--- DEBUG LOGIN START ---');
    try {
        await connectToDatabase();
        console.log('✅ DB Connected');

        const body = await request.json();
        const { mobile, password } = body;
        console.log(`📱 Mobile: ${mobile}`);

        if (!mobile || !password) {
            return NextResponse.json(
                { success: false, error: 'Mobile and password are required' },
                { status: 400 }
            );
        }

        console.log('🔍 Finding user...');
        const user = await User.findOne({ mobile }).select('+password');

        if (!user || !user.password) {
            console.log('❌ User not found or no password');
            return NextResponse.json(
                { success: false, error: 'Invalid mobile number or password' },
                { status: 401 }
            );
        }
        console.log('✅ User found');

        console.log('🔐 Comparing password...');
        const isMatch = await comparePassword(password, user.password);
        console.log(`Password match: ${isMatch}`);

        if (!isMatch) {
            return NextResponse.json(
                { success: false, error: 'Invalid mobile number or password' },
                { status: 401 }
            );
        }

        console.log('🎟️ Signing token...');
        const token = await signToken({
            userId: user._id,
            mobile: user.mobile,
            role: 'student'
        });
        console.log('✅ Token signed');

        const response = NextResponse.json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    mobile: user.mobile,
                    rollNumber: user.rollNumber,
                    walletBalance: user.walletBalance
                },
                message: 'Login successful'
            }
        });

        response.cookies.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60,
            path: '/'
        });

        console.log('🚀 Login complete!');
        return response;

    } catch (error: any) {
        console.error('❌ Login Route Error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error: ' + error.message },
            { status: 500 }
        );
    }
}
