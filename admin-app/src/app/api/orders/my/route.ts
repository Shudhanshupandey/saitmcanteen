import { NextRequest, NextResponse } from 'next/server';
import { verifyStudentToken } from '@/lib/auth';
import { getUserOrders, getUserByMobile } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const student = await verifyStudentToken(request);
        if (!student) {
            return NextResponse.json(
                { success: false, error: 'Not authenticated' },
                { status: 401 }
            );
        }

        const user = await getUserByMobile(student.phone);
        if (!user) {
            return NextResponse.json(
                { success: false, error: 'User not found' },
                { status: 404 }
            );
        }

        const orders = await getUserOrders(user.id);

        return NextResponse.json({
            success: true,
            data: orders,
        });

    } catch (error) {
        console.error('Error fetching user orders:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        );
    }
}
