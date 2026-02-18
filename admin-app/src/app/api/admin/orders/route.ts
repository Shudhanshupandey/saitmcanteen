import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';
import {
    getOrdersByStatus,
    getAdminActiveOrders,
} from '@saitm/db';
import { OrderStatus } from '@/types';

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || 'saitm-canteen-secret-key-change-in-production'
);

export async function GET(request: NextRequest) {
    try {
        // 1. Read admin_token cookie (NOT auth_token)
        const token = request.cookies.get('admin_token')?.value;
        console.log('[AdminOrders] Token present:', !!token);

        if (!token) {
            return NextResponse.json(
                { success: false, error: 'Not authenticated' },
                { status: 401 }
            );
        }

        // 2. Verify token using jose directly (same as admin auth route)
        let payload: any;
        try {
            const result = await jwtVerify(token, JWT_SECRET);
            payload = result.payload;
        } catch (err) {
            console.error('[AdminOrders] Token verification failed:', err);
            return NextResponse.json(
                { success: false, error: 'Invalid or expired token' },
                { status: 401 }
            );
        }

        // 3. Check role (admin auth signs as 'admin' lowercase)
        console.log('[AdminOrders] Token payload role:', payload.role);
        if (!payload || payload.role !== 'admin') {
            return NextResponse.json(
                { success: false, error: 'Unauthorized: Admin access required' },
                { status: 403 }
            );
        }

        const { searchParams } = new URL(request.url);
        const status = searchParams.get('status') as OrderStatus | null;
        const active = searchParams.get('active') === 'true';

        let orders = [];

        try {
            if (active) {
                // Fetch active orders (INCLUDING PENDING)
                orders = await getAdminActiveOrders();
            } else if (status) {
                orders = await getOrdersByStatus(status);
            } else {
                // Fetch all orders
                orders = await getOrdersByStatus();
            }
        } catch (dbError) {
            console.error('[AdminOrders] Database error:', dbError);
            return NextResponse.json(
                { success: false, error: 'Database error fetching orders' },
                { status: 500 }
            );
        }

        console.log(`[AdminOrders] Fetched ${orders.length} orders. Mode: ${active ? 'Active' : status ? 'Status: ' + status : 'All'}`);

        return NextResponse.json({
            success: true,
            data: orders || [],
        });

    } catch (error) {
        console.error('[AdminOrders] Error:', error);
        return NextResponse.json(
            { success: false, error: 'Internal server error' },
            { status: 500 }
        );
    }
}
