
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyStudentToken } from './lib/auth';

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Admin Routes Protection - Skip for Login Page
    if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
        const token = await verifyStudentToken(request);

        // Check if user is authenticated
        if (!token) {
            const loginUrl = new URL('/admin/login', request.url);
            loginUrl.searchParams.set('redirect', pathname);
            return NextResponse.redirect(loginUrl);
        }

        // Check if user is admin
        if (token.role !== 'admin') {
            const homeUrl = new URL('/', request.url);
            homeUrl.searchParams.set('error', 'Unauthorized');
            return NextResponse.redirect(homeUrl);
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/admin/:path*'],
};
