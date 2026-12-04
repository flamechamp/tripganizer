import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySessionToken, SESSION_COOKIE_NAME } from '@/lib/session-token';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isProtectedPath = pathname.startsWith('/trips');
  const isAuthPage = pathname === '/login' || pathname === '/signup';

  if (isProtectedPath) {
    if (!session) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (!session.emailVerified) {
      return NextResponse.redirect(new URL('/verify-email', request.url));
    }
  }

  if (isAuthPage && session && session.emailVerified) {
    return NextResponse.redirect(new URL('/trips', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/trips/:path*', '/login', '/signup'],
};
