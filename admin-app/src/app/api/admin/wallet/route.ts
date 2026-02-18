/**
 * Admin Wallet API Routes
 * GET /api/admin/wallet — view wallet data (transactions, balances, suspicious)
 */

import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import {
    getAllWalletTransactions,
    getAllWalletBalances,
    getSuspiciousTransactions,
} from '@saitm/db';

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || 'saitm-canteen-secret-key-change-in-production'
);

// Verify admin token
async function verifyAdmin(request: NextRequest): Promise<boolean> {
    try {
        const token = request.cookies.get('admin_token')?.value;
        if (!token) return false;

        const { payload } = await jwtVerify(token, JWT_SECRET);
        return payload.role === 'admin';
    } catch {
        return false;
    }
}

/**
 * GET /api/admin/wallet
 * Query params:
 *   - view=transactions — all wallet transactions
 *   - view=balances — all user wallet balances
 *   - view=suspicious — failed/suspicious transactions
 */
export async function GET(request: NextRequest) {
    try {
        // Verify admin authentication
        const isAdmin = await verifyAdmin(request);
        if (!isAdmin) {
            return NextResponse.json(
                { success: false, error: 'Admin authentication required' },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(request.url);
        const view = searchParams.get('view') || 'transactions';

        switch (view) {
            case 'transactions': {
                const limit = parseInt(searchParams.get('limit') || '200', 10);
                const transactions = await getAllWalletTransactions(limit);

                return NextResponse.json({
                    success: true,
                    data: {
                        transactions,
                        total: transactions.length,
                    },
                });
            }

            case 'balances': {
                const users = await getAllWalletBalances();

                // Calculate summary stats
                const totalBalance = users.reduce((sum, u) => sum + u.walletBalance, 0);
                const activeUsers = users.filter(u => u.walletActive).length;

                return NextResponse.json({
                    success: true,
                    data: {
                        users,
                        summary: {
                            totalUsers: users.length,
                            activeUsers,
                            totalBalance,
                            averageBalance: users.length > 0 ? Math.round(totalBalance / users.length) : 0,
                        },
                    },
                });
            }

            case 'suspicious': {
                const transactions = await getSuspiciousTransactions();

                return NextResponse.json({
                    success: true,
                    data: {
                        transactions,
                        total: transactions.length,
                        message: transactions.length > 0
                            ? `${transactions.length} suspicious transaction(s) found`
                            : 'No suspicious transactions',
                    },
                });
            }

            default:
                return NextResponse.json(
                    { success: false, error: 'Invalid view. Use "transactions", "balances", or "suspicious".' },
                    { status: 400 }
                );
        }
    } catch (error) {
        console.error('Admin wallet GET error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        );
    }
}
