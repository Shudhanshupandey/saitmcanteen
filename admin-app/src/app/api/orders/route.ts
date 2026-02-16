import { NextRequest, NextResponse } from 'next/server';
import {
    createOrder,
    getOrdersByStatus,
    getActiveOrders,
    getUserByMobile,
    deductFromWallet,
    rollbackWalletDeduction,
    getUserOrders,
    getFilteredOrders,
} from '@saitm/db';
import { OrderItem, StudentDetails, OrderStatus, Order, PaymentMethod } from '@/types';
import { calculateEstimatedReadyTime, generateOrderId, validatePhone } from '@saitm/db';
import { verifyToken } from '@/lib/auth-helpers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    console.log('[DEBUG] Admin GET /api/orders called');
    try {
        const { searchParams } = new URL(request.url);
        const status = searchParams.get('status') as OrderStatus | 'ALL' | null;
        const active = searchParams.get('active') === 'true';
        const search = searchParams.get('search') || undefined;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '50');
        const startDateStr = searchParams.get('startDate');
        const endDateStr = searchParams.get('endDate');

        const startDate = startDateStr ? new Date(startDateStr) : undefined;
        const endDate = endDateStr ? new Date(endDateStr) : undefined;

        console.log(`[DEBUG] Params: active=${active}, status=${status}, search=${search}`);

        let data: any = [];
        let total = 0;
        let pages = 0;

        try {
            // Check for authentication
            let token = request.cookies.get('auth_token')?.value;

            // Check Authorization header for Bearer token if cookie missing
            if (!token) {
                const authHeader = request.headers.get('Authorization');
                if (authHeader?.startsWith('Bearer ')) {
                    token = authHeader.split(' ')[1];
                    console.log('[DEBUG] Using Bearer Token from Header');
                }
            }

            // Simple Auth check (token existence) - in real app verify role
            // const payload = await verifyToken(token || '');

            if (active) {
                // Keep the 'active' mode for the dashboard quick view
                console.log('[DEBUG] Fetching Active Orders');
                const orders = await getActiveOrders();
                data = orders;
                total = orders.length; // Approximate
                pages = 1;
            } else {
                // Use the new filtered query
                console.log('[DEBUG] Fetching Filtered Orders');
                const result = await getFilteredOrders({
                    status: status || undefined,
                    search,
                    startDate,
                    endDate,
                    page,
                    limit
                });
                data = result.orders;
                total = result.total;
                pages = result.pages;
            }

            console.log(`[DEBUG] Fetched ${data.length} orders`);
        } catch (error) {
            console.error('[DEBUG] Database error:', error);
            data = [];
        }

        return NextResponse.json({
            success: true,
            data,
            pagination: {
                total,
                pages,
                currentPage: page,
                limit
            }
        });
    } catch (error) {
        console.error('[DEBUG] Error fetching orders:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch orders' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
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

        const userId = payload.userId;

        const body = await request.json();
        const {
            studentDetails,
            items,
            totalAmount,
            paymentMethod = 'UPI',
            walletAmountUsed = 0,
            upiAmountUsed = 0,
        } = body as {
            studentDetails: StudentDetails;
            items: OrderItem[];
            totalAmount: number;
            paymentMethod?: PaymentMethod;
            walletAmountUsed?: number;
            upiAmountUsed?: number;
        };

        // Validate required fields
        if (!studentDetails?.name || !studentDetails?.mobile || !studentDetails?.rollNumber) {
            return NextResponse.json(
                { success: false, error: 'Missing student details' },
                { status: 400 }
            );
        }

        if (!items || items.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No items in order' },
                { status: 400 }
            );
        }

        // Validate mobile number
        if (!validatePhone(studentDetails.mobile)) {
            return NextResponse.json(
                { success: false, error: 'Invalid mobile number' },
                { status: 400 }
            );
        }

        // Validate payment amounts match total
        if (paymentMethod === 'WALLET' || paymentMethod === 'MIXED') {
            const declaredTotal = walletAmountUsed + upiAmountUsed;
            if (Math.abs(declaredTotal - totalAmount) > 0.01) {
                return NextResponse.json(
                    { success: false, error: `Payment amounts don't match order total` },
                    { status: 400 }
                );
            }
        }

        // Calculate estimated ready time
        const estimatedReadyTime = calculateEstimatedReadyTime(items).toISOString();

        // Handle wallet-based payments
        let actualWalletUsed = 0;
        let actualUpiUsed = totalAmount;
        let walletDeducted = false;

        // Generate Order ID upfront
        const newOrderId = generateOrderId();
        console.log('[AdminOrderAPI] Generated Order ID:', newOrderId);

        if (paymentMethod === 'WALLET' || paymentMethod === 'MIXED') {
            // Verify user has sufficient wallet balance
            const user = await getUserByMobile(studentDetails.mobile);
            if (!user) {
                return NextResponse.json(
                    { success: false, error: 'Student wallet not found. Please register first.' },
                    { status: 404 }
                );
            }

            if (!user.walletActive) {
                return NextResponse.json(
                    { success: false, error: 'Your wallet is currently disabled.' },
                    { status: 403 }
                );
            }

            actualWalletUsed = walletAmountUsed;
            actualUpiUsed = upiAmountUsed;

            if (paymentMethod === 'WALLET') {
                actualWalletUsed = totalAmount;
                actualUpiUsed = 0;
            }

            if (user.walletBalance < actualWalletUsed) {
                return NextResponse.json(
                    { success: false, error: `Insufficient wallet balance. Available: ₹${user.walletBalance}, Required: ₹${actualWalletUsed}` },
                    { status: 400 }
                );
            }

            // Atomic wallet deduction
            const deductResult = await deductFromWallet(studentDetails.mobile, actualWalletUsed, newOrderId);

            if (!deductResult) {
                return NextResponse.json(
                    { success: false, error: 'Failed to deduct from wallet. Balance may have changed.' },
                    { status: 500 }
                );
            }

            walletDeducted = true;
        }

        // Create the order
        const order = await createOrder(
            userId,
            studentDetails,
            items,
            totalAmount,
            estimatedReadyTime,
            paymentMethod,
            actualWalletUsed,
            actualUpiUsed,
            undefined, // no session passed
            newOrderId
        );

        if (!order) {
            // ROLLBACK wallet deduction if order creation failed
            if (walletDeducted && actualWalletUsed > 0) {
                await rollbackWalletDeduction(studentDetails.mobile, actualWalletUsed, newOrderId);
            }

            return NextResponse.json(
                { success: false, error: 'Failed to create order' },
                { status: 500 }
            );
        }

        // If full wallet payment, auto-complete payment
        let orderResponse = order;
        if (paymentMethod === 'WALLET') {
            orderResponse = { ...order, paymentStatus: 'COMPLETED' as const };
        }

        // Emit new-order event to Socket Server
        try {
            const { io } = await import('socket.io-client');
            const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
            const socket = io(socketUrl);
            socket.emit('new-order', orderResponse);
        } catch (socketError) {
            console.error('Failed to emit socket event:', socketError);
        }

        return NextResponse.json({
            success: true,
            data: {
                ...orderResponse,
                newWalletBalance: walletDeducted ? (await getUserByMobile(studentDetails.mobile))?.walletBalance : undefined
            },
        });
    } catch (error) {
        console.error('Error creating order:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to create order: ' + (error as Error).message },
            { status: 500 }
        );
    }
}
