import { NextRequest, NextResponse } from 'next/server';
import { MenuItem, connectToDatabase } from '@saitm/db';
import { verifyStudentToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

async function isAdmin(request: NextRequest) {
    // In a real app, we check the token role.
    // For now, let's assume if the token is valid, we might need an 'admin' claim.
    // However, looking at auth.ts, verifyStudentToken returns 'role: student'.
    // We should probably rely on a separate admin auth mechanism or update verifyStudentToken.
    // For this specific 'saitm-canteen' context, I'll check if we can reuse the existing token but maybe check a specific env var or database field.
    // But since I don't want to break existing auth, I'll stick to a simple check for now:
    // If we have a 'student_token', let's check if the user associated with it has 'role: admin'.
    // But verifyStudentToken only returns 'student' role in payload for now.

    // Quick fix for this task: Check if the request has a specific header OR if the token payload *could* be admin.
    // I will double check auth.ts content again.
    // ...
    // Actually, verifyStudentToken checks 'role: student' explicitly.
    // I might need to create a `verifyAdminToken` or update `verifyStudentToken` to allow 'admin' role.

    // For now, let's assume we will implement `verifyAdminToken` in `src/lib/auth.ts` soon.
    // I will mock it here or use a placeholder.
    // Actually, looking at previous files, there is `auth_token` for main app login which supports `admin` role.
    // Let's use that.

    const authToken = request.cookies.get('auth_token')?.value;
    // We need to implement verification for this token properly if not already available.
    // 'verifyStudentToken' fallback checks 'auth_token' and allows 'admin' role! 
    // See lines 51-63 in src/lib/auth.ts
    // So verifyStudentToken(request) returning a role 'student' might be masking 'admin'.
    // Wait, line 56: `if ((payload.role === 'student' || payload.role === 'admin') ...)`
    // And line 60: `role: 'student'` -> crucial logic error if it forces 'student'.
    // I should fix `src/lib/auth.ts` to return the actual role.

    const tokenPayload = await verifyStudentToken(request);
    // If I fix auth.ts, this will return 'admin' correctly.
    // So I will assume I fix auth.ts in a moment.

    return tokenPayload?.role === 'admin';
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    await connectToDatabase();
    const { id } = await params;
    try {
        const item = await MenuItem.findById(id);
        if (!item) {
            return NextResponse.json({ success: false, error: 'Item not found' }, { status: 404 });
        }
        return NextResponse.json({ success: true, data: item });
    } catch (error) {
        return NextResponse.json({ success: false, error: 'Failed to fetch item' }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    await connectToDatabase();
    if (!(await isAdmin(request))) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { id } = await params;
        const body = await request.json();
        const updatedItem = await MenuItem.findByIdAndUpdate(id, body, { new: true });
        if (!updatedItem) {
            return NextResponse.json({ success: false, error: 'Item not found' }, { status: 404 });
        }

        // Emit Socket Update
        try {
            const { emitMenuUpdate } = await import('@/lib/socket');
            emitMenuUpdate();
        } catch (e) { console.error('Socket emit failed', e); }

        return NextResponse.json({ success: true, data: updatedItem });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message || 'Failed to update item' }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    await connectToDatabase();
    if (!(await isAdmin(request))) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { id } = await params;
        const deletedItem = await MenuItem.findByIdAndDelete(id);
        if (!deletedItem) {
            return NextResponse.json({ success: false, error: 'Item not found' }, { status: 404 });
        }

        // Emit Socket Update
        try {
            const { emitMenuUpdate } = await import('@/lib/socket');
            emitMenuUpdate();
        } catch (e) { console.error('Socket emit failed', e); }

        return NextResponse.json({ success: true, data: { message: 'Item deleted' } });
    } catch (error) {
        return NextResponse.json({ success: false, error: 'Failed to delete item' }, { status: 500 });
    }
}
