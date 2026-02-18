import { NextRequest, NextResponse } from 'next/server';
import { getAnalytics } from '@saitm/db';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const period = (searchParams.get('period') || 'today') as 'today' | 'week' | 'month' | 'year';

        const analytics = await getAnalytics(period);

        return NextResponse.json({
            success: true,
            data: analytics,
        });
    } catch (error) {
        console.error('Error fetching analytics:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch analytics' },
            { status: 500 }
        );
    }
}
