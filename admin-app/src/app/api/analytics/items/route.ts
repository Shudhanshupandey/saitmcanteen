
import { NextRequest, NextResponse } from 'next/server';
import { getItemPerformance } from '@saitm/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '5');

        const data = await getItemPerformance(limit);

        return NextResponse.json({
            success: true,
            data
        });
    } catch (error: any) {
        console.error('Item Analytics Error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch item analytics' },
            { status: 500 }
        );
    }
}
