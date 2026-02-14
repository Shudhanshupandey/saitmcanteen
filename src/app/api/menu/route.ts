import { NextRequest, NextResponse } from 'next/server';
import { getAvailableMenu, getMenu } from '@/lib/db';
import { MenuItem } from '@/types';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const showAll = searchParams.get('all') === 'true';

        let menu: MenuItem[] = [];
        try {
            menu = showAll ? await getMenu() : await getAvailableMenu();
        } catch (error) {
            console.error('Database error:', error);
            // Return empty menu if database not configured
            menu = [];
        }

        return NextResponse.json({
            success: true,
            data: menu,
        });
    } catch (error) {
        console.error('Error fetching menu:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch menu' },
            { status: 500 }
        );
    }
}
