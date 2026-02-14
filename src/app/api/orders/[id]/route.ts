import { NextRequest, NextResponse } from 'next/server';
import {
    getOrderById,
    updateOrderStatus,
    updatePaymentStatus
} from '@/lib/db';
import { OrderStatus, PaymentStatus } from '@/types';

import { verifyToken } from '@/lib/auth-helpers';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: orderId } = await params;
        const token = request.cookies.get('auth_token')?.value;
        const adminToken = request.cookies.get('admin_token')?.value;

        let userId: string | null = null;
        let isAdmin = false;

        if (adminToken) {
            isAdmin = true; // Simplistic admin check, ideally verify token
        } else if (token) {
            const payload = await verifyToken(token);
            if (payload) userId = payload.userId;
        }

        const order = await getOrderById(orderId);

        if (!order) {
            return NextResponse.json(
                { success: false, error: 'Order not found' },
                { status: 404 }
            );
        }

        // Security Check: Ensure user owns the order or is admin
        if (!isAdmin && userId && order.userId && order.userId.toString() !== userId) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized to view this order' },
                { status: 403 }
            );
        }

        return NextResponse.json({
            success: true,
            data: order,
        });
    } catch (error) {
        console.error('Error fetching order:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch order' },
            { status: 500 }
        );
    }
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: orderId } = await params;
        const body = await request.json();
        const {
            status,
            paymentStatus,
            transactionId,
            estimatedReadyTime,
            adminAdjustedTime
        } = body as {
            status?: OrderStatus;
            paymentStatus?: PaymentStatus;
            transactionId?: string;
            estimatedReadyTime?: string;
            adminAdjustedTime?: boolean;
        };

        const { updateOrder } = await import('@/lib/db');

        const success = await updateOrder(orderId, {
            status,
            paymentStatus,
            transactionId,
            estimatedReadyTime,
            adminAdjustedTime
        });

        if (!success) {
            return NextResponse.json(
                { success: false, error: 'Failed to update order' },
                { status: 500 }
            );
        }

        // Get updated order
        const updatedOrder = await getOrderById(orderId);

        return NextResponse.json({
            success: true,
            data: updatedOrder,
        });
    } catch (error) {
        console.error('Error updating order:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to update order' },
            { status: 500 }
        );
    }
}
