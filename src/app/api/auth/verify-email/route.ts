import { NextRequest, NextResponse } from 'next/server';
import {
  consumeEmailVerificationToken,
  setSessionCookie,
  getSessionPayload,
  createEmailVerificationToken,
} from '@/lib/auth';
import { sendVerificationEmail } from '@/lib/mail';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = String(body.token || '').trim();

    if (!token) {
      return NextResponse.json(
        { error: 'Verification token is required.' },
        { status: 400 }
      );
    }

    const result = await consumeEmailVerificationToken(token);
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const { user } = result;
    await setSessionCookie({
      userId: user.id,
      email: user.email,
      name: user.name,
      emailVerified: true,
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emailVerified: true,
      },
    });
  } catch (error) {
    console.error('Verify email error:', error);
    return NextResponse.json(
      { error: 'Failed to verify email.' },
      { status: 500 }
    );
  }
}

// Resend verification email for currently logged-in (unverified) user
export async function PUT() {
  try {
    const session = await getSessionPayload();
    if (!session) {
      return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    if (user.emailVerifiedAt) {
      await setSessionCookie({
        userId: user.id,
        email: user.email,
        name: user.name,
        emailVerified: true,
      });
      return NextResponse.json({ alreadyVerified: true });
    }

    const rawToken = await createEmailVerificationToken(user.id);
    const { verifyUrl, sent } = await sendVerificationEmail(
      user.email,
      user.name,
      rawToken
    );

    return NextResponse.json({
      sent,
      verifyUrl,
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    return NextResponse.json(
      { error: 'Failed to resend verification email.' },
      { status: 500 }
    );
  }
}
