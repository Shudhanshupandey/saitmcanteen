
import { NextRequest, NextResponse } from 'next/server';
import { getUserAnalytics } from '@saitm/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const data = await getUserAnalytics();

        return NextResponse.json({
            success: true,
            data
        });
    } catch (error: any) {
        console.error('User Analytics Error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch user analytics' },
            { status: 500 }
        );
    }
}
