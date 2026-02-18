
import { NextRequest, NextResponse } from 'next/server';
import { getDailyRevenueAnalytics } from '@saitm/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const days = parseInt(searchParams.get('days') || '7');

        const data = await getDailyRevenueAnalytics(days);

        return NextResponse.json({
            success: true,
            data
        });
    } catch (error: any) {
        console.error('Revenue Analytics Error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch revenue analytics' },
            { status: 500 }
        );
    }
}
