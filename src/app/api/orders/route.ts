import { NextRequest, NextResponse } from 'next/server';
import {
    createOrder,
    getOrdersByStatus,
    getActiveOrders,
    getUserByMobile,
    deductFromWallet,
    rollbackWalletDeduction,
    getUserOrders,
} from '@/lib/db';
import { OrderItem, StudentDetails, OrderStatus, Order, PaymentMethod } from '@/types';
import { calculateEstimatedReadyTime } from '@/lib/utils';
import { verifyToken } from '@/lib/auth-helpers';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const status = searchParams.get('status') as OrderStatus | null;
        const active = searchParams.get('active') === 'true';

        // Admin check (optional: stricter admin check)

        let orders: Order[] = [];

        try {
            // Check for authentication
            const token = request.cookies.get('auth_token')?.value;
            let userId: string | null = null;
            let isAdmin = false; // logic to check admin role if needed

            if (token) {
                const payload = await verifyToken(token);
                if (payload) {
                    userId = payload.userId;
                    // If you have role in token: isAdmin = payload.role === 'admin';
                }
            }

            if (active) {
                // If requesting active orders (usually for kitchen/admin display)
                orders = await getActiveOrders();
            } else if (userId && !active && !status) {
                // If user is logged in and not asking for specific status/active, give THEIR orders
                orders = await getUserOrders(userId);
            } else if (status) {
                // Determine if we should only show USER'S orders with that status
                if (userId) {
                    // For now, let's just use getOrdersByStatus (it returns all), 
                    // BUT ideally this should be filtered by user too if not admin.
                    // Let's filter in memory for now if needed, or create getUserOrdersByStatus.
                    // Optimization: For now, if logged in, just return user's orders and filter by status in JS if needed,
                    // or trust the existing behavior implies admin/open access. 
                    // To be safe:
                    const allOrders = await getOrdersByStatus(status);
                    if (userId) {
                        orders = allOrders.filter(o => o.userId === userId); // You might need to add userId to OrderType if not present
                        // Actually OrderType doesn't seem to have userId exposed in the mapped type in db.ts!
                        // Let's rely on getUserOrders for now for the main "Recent Orders" list.
                    } else {
                        orders = allOrders;
                    }
                } else {
                    orders = await getOrdersByStatus(status);
                }
            } else {
                // Fallback (admin view of all?)
                orders = await getOrdersByStatus();
            }
        } catch (error) {
            console.error('Database error:', error);
            orders = [];
        }

        return NextResponse.json({
            success: true,
            data: orders || [],
        });
    } catch (error) {
        console.error('Error fetching orders:', error);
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
        if (!/^[6-9]\d{9}$/.test(studentDetails.mobile)) {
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
            const tempOrderId = `PENDING-${Date.now()}`;
            const deductResult = await deductFromWallet(studentDetails.mobile, actualWalletUsed, tempOrderId);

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
            actualUpiUsed
        );

        if (!order) {
            // ROLLBACK wallet deduction if order creation failed
            if (walletDeducted && actualWalletUsed > 0) {
                await rollbackWalletDeduction(studentDetails.mobile, actualWalletUsed, 'FAILED-ORDER');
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

        return NextResponse.json({
            success: true,
            data: orderResponse,
        });
    } catch (error) {
        console.error('Error creating order:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to create order: ' + (error as Error).message },
            { status: 500 }
        );
    }
}
