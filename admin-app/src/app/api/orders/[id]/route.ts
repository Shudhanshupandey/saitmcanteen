import { NextRequest, NextResponse } from 'next/server';
import {
    getOrderById,
    updateOrderStatus,
    updatePaymentStatus
} from '@saitm/db';
import { OrderStatus, PaymentStatus } from '@/types';

import { verifyToken } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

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
            isAdmin = true; // Simplistic admin check
        } else {
            const { verifyStudentToken } = await import('@/lib/auth');
            const student = await verifyStudentToken(request);

            if (student) {
                // Get User ID from mobile
                const { getUserByMobile } = await import('@saitm/db');
                const user = await getUserByMobile(student.phone);
                if (user) {
                    userId = user.id; // user.id is string from mapUserToType
                }
            }
        }

        const order = await getOrderById(orderId);

        if (!order) {
            return NextResponse.json(
                { success: false, error: 'Order not found' },
                { status: 404 }
            );
        }

        // Security Check: Ensure user owns the order or is admin
        if (!isAdmin && userId && order.userId && order.userId !== userId) {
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

        const { updateOrder } = await import('@saitm/db');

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

        // Emit socket event for real-time updates
        if (updatedOrder) {
            try {
                const { io } = await import('socket.io-client');
                const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
                const socket = io(socketUrl);

                if (status) {
                    socket.emit('update-order-status', {
                        orderId,
                        status
                    });
                }
            } catch (err) {
                console.error('Socket emit error:', err);
            }
        }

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
