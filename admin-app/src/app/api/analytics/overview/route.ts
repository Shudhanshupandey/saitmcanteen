
import { NextRequest, NextResponse } from 'next/server';
import { getDashboardStats } from '@saitm/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const stats = await getDashboardStats();

        return NextResponse.json({
            success: true,
            data: stats
        });
    } catch (error: any) {
        console.error('Analytics Error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch analytics' },
            { status: 500 }
        );
    }
}
