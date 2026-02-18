import { NextRequest, NextResponse } from 'next/server';
import { SignJWT, jwtVerify } from 'jose';

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'saitm2024';
const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || 'saitm-canteen-secret-key-change-in-production'
);

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { username, password } = body;

        // Validate credentials
        if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
            return NextResponse.json(
                { success: false, error: 'Invalid credentials' },
                { status: 401 }
            );
        }

        // Generate JWT token
        const token = await new SignJWT({ username, role: 'admin' })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('24h')
            .sign(JWT_SECRET);

        // Set HTTP-only cookie
        const response = NextResponse.json({
            success: true,
            data: { message: 'Login successful' },
        });

        response.cookies.set('admin_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 24, // 24 hours
            path: '/',
        });

        return response;
    } catch (error) {
        console.error('Auth error:', error);
        return NextResponse.json(
            { success: false, error: 'Authentication failed' },
            { status: 500 }
        );
    }
}

export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('admin_token')?.value;

        if (!token) {
            return NextResponse.json(
                { success: false, error: 'Not authenticated' },
                { status: 401 }
            );
        }

        // Verify token
        const { payload } = await jwtVerify(token, JWT_SECRET);

        return NextResponse.json({
            success: true,
            data: {
                authenticated: true,
                username: payload.username,
                role: payload.role,
            },
        });
    } catch (error) {
        return NextResponse.json(
            { success: false, error: 'Invalid or expired token' },
            { status: 401 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    const response = NextResponse.json({
        success: true,
        data: { message: 'Logged out successfully' },
    });

    response.cookies.delete('admin_token');

    return response;
}

// Helper function to verify admin token (for use in other routes)
export async function verifyAdminToken(request: NextRequest): Promise<boolean> {
    try {
        const token = request.cookies.get('admin_token')?.value;
        if (!token) return false;

        await jwtVerify(token, JWT_SECRET);
        return true;
    } catch {
        return false;
    }
}
