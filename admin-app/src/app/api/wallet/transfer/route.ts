import { NextRequest, NextResponse } from 'next/server';
import { transferMoney, getUserByMobile } from '@/lib/db';
import { verifyStudentToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
    try {
        // Verify Authentication
        const user = await verifyStudentToken(req);
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const { receiverMobile, amount } = body;

        // Basic Validation
        if (!receiverMobile || !amount) {
            return NextResponse.json(
                { error: 'Receiver mobile and amount are required' },
                { status: 400 }
            );
        }

        const parsedAmount = parseFloat(amount);
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
            return NextResponse.json(
                { error: 'Invalid amount' },
                { status: 400 }
            );
        }

        // Perform Transfer
        const result = await transferMoney(user.phone, receiverMobile, parsedAmount);

        if (!result || !result.success) {
            return NextResponse.json(
                { error: result?.message || 'Transfer failed' },
                { status: 400 }
            );
        }

        return NextResponse.json({
            success: true,
            message: result.message,
            transactionId: result.transactionId
        });

    } catch (error) {
        console.error('Transfer API Error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}
