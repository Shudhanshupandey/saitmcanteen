import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Order from '@/models/Order';
import { verifyToken } from '@/lib/auth-helpers';
import { getUserOrders } from '@/lib/db';

export async function GET(request: NextRequest) {
    try {
        const token = request.cookies.get('auth_token')?.value;

        if (!token) {
            return NextResponse.json(
                { success: false, error: 'Not authenticated' },
                { status: 401 }
            );
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json(
                { success: false, error: 'Invalid token' },
                { status: 401 }
            );
        }

        await connectToDatabase();

        // Use the shared helper function
        const orders = await getUserOrders(payload.userId);

        // The helper already maps to OrderType, but we might need to adjust if the frontend expects specific fields
        // specific to this API route's previous response format.
        // Looking at the previous code, it returned: id, items (name, quantity, price), totalAmount, status, createdAt, estimatedReadyTime

        const mappedOrders = orders.map(order => ({
            id: order.id,
            items: order.items,
            totalAmount: order.totalAmount,
            status: order.status,
            createdAt: order.createdAt,
            estimatedReadyTime: order.estimatedReadyTime
        }));

        return NextResponse.json({
            success: true,
            data: mappedOrders
        });

    } catch (error) {
        console.error('Fetch orders error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        );
    }
}
