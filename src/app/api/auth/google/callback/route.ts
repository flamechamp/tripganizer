import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { setSessionCookie } from '@/lib/auth';

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL('/login?error=Google+OAuth+failed', req.url)
    );
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${baseUrl}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(
        new URL('/login?error=Failed+to+exchange+Google+token', req.url)
      );
    }

    const tokenData = await tokenRes.json();
    const userRes = await fetch(
      'https://www.googleapis.com/oauth2/v3/userinfo',
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );

    if (!userRes.ok) {
      return NextResponse.redirect(
        new URL('/login?error=Failed+to+fetch+Google+profile', req.url)
      );
    }

    const profile = await userRes.json();
    const email = String(profile.email || '')
      .trim()
      .toLowerCase();
    const googleSub = String(profile.sub || '');

    if (!email || !googleSub) {
      return NextResponse.redirect(
        new URL('/login?error=Invalid+Google+profile', req.url)
      );
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ googleSub }, { email }],
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: profile.name || null,
          googleSub,
          avatarUrl: profile.picture || null,
          emailVerifiedAt: new Date(),
        },
      });
    } else {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleSub: user.googleSub || googleSub,
          avatarUrl: user.avatarUrl || profile.picture || null,
          emailVerifiedAt: user.emailVerifiedAt || new Date(),
          name: user.name || profile.name || null,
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
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    return NextResponse.redirect(
      new URL('/login?error=Google+OAuth+unexpected+error', req.url)
    );
  }
}
