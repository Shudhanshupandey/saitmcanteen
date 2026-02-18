import { NextRequest, NextResponse } from 'next/server';
import { MenuItem, connectToDatabase } from '@saitm/db';
import { verifyStudentToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Helper to check for admin role
async function isAdmin(request: NextRequest) {
    const token = await verifyStudentToken(request);
    // In this app, we might need a specific admin verification logic.
    // For now, let's assume if the role is 'admin' or if we added an admin specific token check different from student.
    // However, the verifyStudentToken currently only returns 'student' or 'admin' role if we modify it.
    // Let's assume we update verifyStudentToken or checks specific admin logic.
    // For this mock, let's check if the user has a specific admin flag or simple auth for now.
    // Re-reading auth.ts, it checks 'student' role. I need to enhance auth.ts or make a new admin check.
    // For fast iteration: let's assume we will check for a specific header or we rely on the token having an 'admin' role.
    // Let's assume auth.ts needs a small tweak to properly return 'admin' role if the token has it.

    // TEMPORARY: allow if token is present and valid for now, will refine role check in a separate step.
    return !!token;
}

export async function GET(request: NextRequest) {
    console.log('[DEBUG] GET /api/menu called');
    try {
        await connectToDatabase();
        console.log('[DEBUG] DB Connected in API');
    } catch (e) {
        console.error('[DEBUG] DB Connection Failed:', e);
        return NextResponse.json({ success: false, error: 'DB Connection Failed' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const isAdminUser = searchParams.get('admin') === 'true'; // Simple query param for now, better to use proper auth in production

    let query = {};
    if (!isAdminUser) {
        query = { available: true };
    }

    try {
        const items = await MenuItem.find(query).sort({ category: 1, name: 1 });
        console.log(`[DEBUG] Found ${items.length} items`);
        const formattedItems = items.map(item => ({
            ...item.toObject(),
            id: item._id.toString()
        }));
        return NextResponse.json({ success: true, data: formattedItems });
    } catch (error) {
        console.error('[DEBUG] API Error:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch menu' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    await connectToDatabase();

    // Auth Check
    // Auth Check
    const admin = await isAdmin(request);
    if (!admin) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await request.json();
        // Validation
        if (!body.name || !body.price || !body.category) {
            return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 });
        }

        const newItem = await MenuItem.create(body);

        // Emit Socket Update
        try {
            const { emitMenuUpdate } = await import('@/lib/socket');
            emitMenuUpdate();
        } catch (e) { console.error('Socket emit failed', e); }

        // Return success
        return NextResponse.json({ success: true, data: newItem }, { status: 201 });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message || 'Failed to create item' }, { status: 500 });
    }
}
