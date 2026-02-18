/**
 * Wallet API Routes
 * POST /api/wallet — register/login student
 * GET /api/wallet — get wallet balance & transactions
 */

import { NextRequest, NextResponse } from 'next/server';
import { createStudentToken, verifyStudentToken } from '@/lib/auth';
import {
    getOrCreateUser,
    getUserByMobile,
    addMoneyToWallet,
    getWalletTransactions,
} from '@/lib/db';

/**
 * GET /api/wallet
 * Query params:
 *   - action=balance — get wallet balance (requires student_token)
 *   - action=transactions — get transaction history (requires student_token)
 */
// Force dynamic to prevent caching
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const student = await verifyStudentToken(request);
        if (!student) {
            return NextResponse.json(
                { success: false, error: 'Not authenticated. Please register/login first.' },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(request.url);
        const action = searchParams.get('action') || 'balance';

        const headers = {
            'Cache-Control': 'no-store, max-age=0, must-revalidate',
        };

        if (action === 'balance') {
            const user = await getUserByMobile(student.phone);
            if (!user) {
                console.error(`[WalletAPI] User not found for phone: ${student.phone}`);
                return NextResponse.json(
                    { success: false, error: 'User not found' },
                    { status: 404 }
                );
            }

            console.log(`[WalletAPI] Balance for ${student.phone}: ${user.walletBalance}`);

            return NextResponse.json({
                success: true,
                data: {
                    phone: user.mobile,
                    name: user.name,
                    walletBalance: user.walletBalance,
                    walletActive: user.walletActive,
                },
            }, { headers });
        }

        if (action === 'transactions') {
            const limit = parseInt(searchParams.get('limit') || '50', 10);
            const transactions = await getWalletTransactions(student.phone, limit);

            return NextResponse.json({
                success: true,
                data: { transactions },
            }, { headers });
        }

        return NextResponse.json(
            { success: false, error: 'Invalid action. Use "balance" or "transactions".' },
            { status: 400 }
        );
    } catch (error) {
        console.error('Wallet GET error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        );
    }
}

/**
 * POST /api/wallet
 * Body:
 *   - action: 'register' | 'add-money'
 *
 * For register: { action: 'register', phone, name, rollNumber }
 * For add-money: { action: 'add-money', amount, referenceId } (requires student_token)
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { action } = body;

        // ====== REGISTER / LOGIN ======
        if (action === 'register') {
            const { phone, name, rollNumber } = body;

            // Validate
            if (!phone || !name || !rollNumber) {
                return NextResponse.json(
                    { success: false, error: 'Phone, name, and roll number are required.' },
                    { status: 400 }
                );
            }

            // Validate phone format (10 digit Indian number)
            if (!/^[6-9]\d{9}$/.test(phone)) {
                return NextResponse.json(
                    { success: false, error: 'Invalid phone number. Must be a 10-digit Indian number.' },
                    { status: 400 }
                );
            }

            // Create or get user
            const user = await getOrCreateUser(phone, name, rollNumber);

            // Create JWT token
            const token = await createStudentToken(phone, name);

            // Set cookie and return
            const response = NextResponse.json({
                success: true,
                data: {
                    phone: user.mobile,
                    name: user.name,
                    rollNumber: user.rollNumber,
                    walletBalance: user.walletBalance,
                    walletActive: user.walletActive,
                    isNew: user.walletBalance === 0,
                },
            });

            response.cookies.set('student_token', token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 30 * 24 * 60 * 60, // 30 days
                path: '/',
            });

            return response;
        }

        // ====== ADD MONEY ======
        if (action === 'add-money') {
            const student = await verifyStudentToken(request);
            if (!student) {
                return NextResponse.json(
                    { success: false, error: 'Not authenticated.' },
                    { status: 401 }
                );
            }

            const { amount, referenceId } = body;

            // Validate amount
            if (!amount || typeof amount !== 'number' || amount <= 0) {
                return NextResponse.json(
                    { success: false, error: 'Amount must be a positive number.' },
                    { status: 400 }
                );
            }

            if (amount > 10000) {
                return NextResponse.json(
                    { success: false, error: 'Maximum top-up amount is ₹10,000.' },
                    { status: 400 }
                );
            }

            if (!referenceId || typeof referenceId !== 'string' || referenceId.trim().length < 3) {
                return NextResponse.json(
                    { success: false, error: 'A valid UPI transaction reference ID is required.' },
                    { status: 400 }
                );
            }

            // Add money to wallet
            const result = await addMoneyToWallet(student.phone, amount, referenceId.trim());

            if (!result) {
                return NextResponse.json(
                    { success: false, error: 'Failed to add money. Please try again.' },
                    { status: 500 }
                );
            }

            return NextResponse.json({
                success: true,
                data: {
                    newBalance: result.newBalance,
                    transactionId: result.transactionId,
                    message: `₹${amount} added to your wallet successfully!`,
                },
            });
        }

        return NextResponse.json(
            { success: false, error: 'Invalid action. Use "register" or "add-money".' },
            { status: 400 }
        );
    } catch (error) {
        console.error('Wallet POST error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        );
    }
}
