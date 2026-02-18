import { NextRequest, NextResponse } from 'next/server';
import { User, connectToDatabase } from '@saitm/db';
import { comparePassword, signToken } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
    try {
        await connectToDatabase();
        const body = await request.json();
        const { mobile, password } = body;
        console.log('[Login] Attempt for:', mobile);

        if (!mobile || !password) {
            return NextResponse.json(
                { success: false, error: 'Mobile and password are required' },
                { status: 400 }
            );
        }

        // Find user and select password
        const user = await User.findOne({ mobile }).select('+password');

        if (!user || !user.password) {
            return NextResponse.json(
                { success: false, error: 'Invalid mobile number or password' },
                { status: 401 }
            );
        }

        // Verify password
        const isMatch = await comparePassword(password, user.password);
        if (!isMatch) {
            return NextResponse.json(
                { success: false, error: 'Invalid mobile number or password' },
                { status: 401 }
            );
        }

        // Create JWT token
        const token = await signToken({
            userId: user._id.toString(),
            mobile: user.mobile,
            role: user.role || 'student'
        });

        // Create response with cookie
        const response = NextResponse.json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    name: user.name,
                    mobile: user.mobile,
                    rollNumber: user.rollNumber,
                    walletBalance: user.walletBalance,
                    role: user.role || 'student'
                },
                message: 'Login successful'
            }
        });

        response.cookies.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 7 * 24 * 60 * 60, // 7 days
            path: '/'
        });

        return response;

    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        );
    }
}
