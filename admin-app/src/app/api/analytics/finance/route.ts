
import { NextRequest, NextResponse } from 'next/server';
import { getFinancialStats } from '@saitm/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
    try {
        const data = await getFinancialStats();

        return NextResponse.json({
            success: true,
            data
        });
    } catch (error: any) {
        console.error('Financial Analytics Error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch financial stats' },
            { status: 500 }
        );
    }
}
