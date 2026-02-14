import { NextRequest, NextResponse } from 'next/server';
import User from '@/models/User';
import { connectToDatabase } from '@/lib/mongodb';
import { hashPassword, signToken } from '@/lib/auth-helpers';

export async function POST(request: NextRequest) {
    try {
        await connectToDatabase();
        const body = await request.json();
        const { name, mobile, rollNumber, password } = body;

        console.log('[Signup] Received fields:', { name: !!name, mobile: !!mobile, rollNumber: !!rollNumber, password: !!password });
        console.log('[Signup] Raw body keys:', Object.keys(body));

        // Validation
        if (!name || !mobile || !rollNumber || !password) {
            return NextResponse.json(
                { success: false, error: 'All fields are required' },
                { status: 400 }
            );
        }

        if (password.length < 6) {
            return NextResponse.json(
                { success: false, error: 'Password must be at least 6 characters' },
                { status: 400 }
            );
        }

        // Check if user already exists
        const existingUser = await User.findOne({ mobile });
        if (existingUser) {
            return NextResponse.json(
                { success: false, error: 'User with this mobile number already exists' },
                { status: 400 }
            );
        }

        // Hash password and create user
        const hashedPassword = await hashPassword(password);
        const newUser = await User.create({
            name,
            mobile,
            rollNumber,
            password: hashedPassword,
            walletBalance: 0,
            walletActive: true
        });

        // Generate token
        const token = await signToken({
            userId: newUser._id.toString(),
            mobile: newUser.mobile,
            role: 'student'
        });

        // Create response with cookie
        const response = NextResponse.json({
            success: true,
            data: {
                user: {
                    id: newUser._id,
                    name: newUser.name,
                    mobile: newUser.mobile,
                    rollNumber: newUser.rollNumber,
                    walletBalance: newUser.walletBalance
                },
                message: 'Signup successful'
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
        console.error('Signup error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        );
    }
}
