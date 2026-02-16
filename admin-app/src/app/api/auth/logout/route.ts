import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    const response = NextResponse.json({
        success: true,
        data: { message: 'Logged out successfully' }
    });

    response.cookies.delete('auth_token');
    return response;
}
