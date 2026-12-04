import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE_NAME = 'itinerary_session';

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || 'dev_super_secret_key_change_in_prod';
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  email: string;
  name?: string | null;
  emailVerified: boolean;
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.userId || typeof payload.userId !== 'string') {
      return null;
    }
    return {
      userId: payload.userId,
      email: String(payload.email || ''),
      name: payload.name ? String(payload.name) : null,
      emailVerified: Boolean(payload.emailVerified),
    };
  } catch {
    return null;
  }
}
