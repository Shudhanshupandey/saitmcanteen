/**
 * Student Authentication Helper
 * JWT-based auth for student wallet operations
 */

import { SignJWT, jwtVerify } from 'jose';
import { NextRequest } from 'next/server';

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || 'saitm-canteen-secret-key-change-in-production'
);

export interface StudentTokenPayload {
    phone: string;
    name: string;
    role: 'student' | 'admin';
}

/**
 * Create a JWT token for a student
 */
export async function createStudentToken(phone: string, name: string): Promise<string> {
    return new SignJWT({ phone, name, role: 'student' })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setExpirationTime('30d') // Students stay logged in for 30 days
        .sign(JWT_SECRET);
}

/**
 * Verify a student JWT token from the request cookie
 * Returns the payload if valid, null if invalid/missing
 */
export async function verifyStudentToken(
    request: NextRequest
): Promise<StudentTokenPayload | null> {
    try {
        // 1. Try student_token first
        const token = request.cookies.get('student_token')?.value;
        if (token) {
            const { payload } = await jwtVerify(token, JWT_SECRET);
            if (payload.role === 'student' && payload.phone) {
                return {
                    phone: payload.phone as string,
                    name: payload.name as string,
                    role: 'student',
                };
            }
        }

        // 2. Fallback to auth_token (Main App Login)
        const authToken = request.cookies.get('auth_token')?.value;
        if (authToken) {
            const { payload } = await jwtVerify(authToken, JWT_SECRET);
            // auth_token uses 'mobile' instead of 'phone'
            if ((payload.role === 'student' || payload.role === 'admin') && payload.mobile) {
                return {
                    phone: payload.mobile as string,
                    name: payload.name as string || 'Student',
                    role: payload.role as 'student' | 'admin',
                };
            }
        }

        return null;
    } catch {
        return null;
    }
}
