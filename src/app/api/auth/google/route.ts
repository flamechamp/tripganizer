import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { setSessionCookie } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const isDemo = req.nextUrl.searchParams.get('demo') === '1';

  // If GOOGLE_CLIENT_ID is configured and not explicitly requesting demo mode, redirect to Google OAuth 2.0
  if (clientId && !isDemo) {
    const redirectUri = `${baseUrl}/api/auth/google/callback`;
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
    });
    return NextResponse.redirect(
      `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
    );
  }

  // If GOOGLE_CLIENT_ID is not configured in local Docker dev, sign in/link a demo Google account
  const demoEmail = 'traveler.google@example.com';
  const demoGoogleSub = 'google-oauth-demo-sub-10001';

  let user = await prisma.user.findFirst({
    where: {
      OR: [{ googleSub: demoGoogleSub }, { email: demoEmail }],
    },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: demoEmail,
        name: 'Alex Rivera (Google)',
        googleSub: demoGoogleSub,
        emailVerifiedAt: new Date(),
      },
    });
  } else if (!user.googleSub || !user.emailVerifiedAt) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        googleSub: user.googleSub || demoGoogleSub,
        emailVerifiedAt: user.emailVerifiedAt || new Date(),
      },
    });
  }

  await setSessionCookie({
    userId: user.id,
    email: user.email,
    name: user.name,
    emailVerified: true,
  });

  return NextResponse.redirect(new URL('/trips', req.url));
}
