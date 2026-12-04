'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlToken = searchParams.get('token');

  const [verifying, setVerifying] = useState(Boolean(urlToken));
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);

  useEffect(() => {
    const saved = sessionStorage.getItem('dev_verify_url');
    if (saved) {
      setDevVerifyUrl(saved);
    }
  }, []);

  useEffect(() => {
    if (urlToken) {
      verifyToken(urlToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlToken]);

  async function verifyToken(token: string) {
    setVerifying(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to verify email.');
        setVerifying(false);
        return;
      }
      sessionStorage.removeItem('dev_verify_url');
      setVerified(true);
      setVerifying(false);
      setTimeout(() => {
        router.push('/trips');
        router.refresh();
      }, 1200);
    } catch {
      setError('Network error while verifying token.');
      setVerifying(false);
    }
  }

  async function handleResend() {
    setResending(true);
    setResendSuccess(false);
    setError(null);
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'PUT',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not resend verification email.');
      } else if (data.alreadyVerified) {
        router.push('/trips');
      } else {
        setResendSuccess(true);
        if (data.verifyUrl) {
          sessionStorage.setItem('dev_verify_url', data.verifyUrl);
          setDevVerifyUrl(data.verifyUrl);
        }
      }
    } catch {
      setError('Network error while resending email.');
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-surface via-canvas-cream to-surface px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-border-warm/60 shadow-[0_8px_32px_rgba(255,90,54,0.08)] p-8 text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#FF5A36] to-[#FFB800] flex items-center justify-center text-white shadow-[0_4px_12px_rgba(255,90,54,0.3)]">
            <span className="material-symbols-outlined text-[24px]">
              explore
            </span>
          </div>
          <span className="font-bold text-xl tracking-tight text-text-espresso">
            Tripganizer
          </span>
        </Link>

        {verifying ? (
          <div className="py-6">
            <span className="material-symbols-outlined text-[40px] text-primary animate-spin mb-4">
              progress_activity
            </span>
            <h1 className="text-xl font-bold text-text-espresso">
              Verifying your email...
            </h1>
            <p className="text-sm text-text-muted mt-1">
              Please wait while we confirm your account.
            </p>
          </div>
        ) : verified ? (
          <div className="py-6">
            <div className="w-14 h-14 rounded-full bg-badge-finalized-bg text-badge-finalized-mint flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[32px]">
                check_circle
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-text-espresso">
              Email Verified! ✨
            </h1>
            <p className="text-sm text-text-muted mt-2 mb-6">
              Your account is now active. Redirecting to your Sunlit Trips
              dashboard...
            </p>
            <Link
              href="/trips"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-gradient-to-r from-primary to-[#ff7347] text-white font-bold text-sm shadow-[0_4px_14px_rgba(255,90,54,0.3)]"
            >
              Go to Trips Workspace
            </Link>
          </div>
        ) : (
          <div>
            <div className="w-14 h-14 rounded-2xl bg-amber-warm-bg border border-border-warm text-primary flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[28px]">
                mark_email_read
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-text-espresso">
              Check your inbox
            </h1>
            <p className="text-sm text-text-muted mt-2 leading-relaxed">
              We sent a verification link to your email address. Click the
              confirmation link in the email to unlock your trip workspaces.
            </p>

            {error && (
              <div className="mt-5 p-3.5 rounded-2xl bg-error-container/70 border border-error/30 text-on-error-container text-xs text-left">
                {error}
              </div>
            )}

            {resendSuccess && (
              <div className="mt-5 p-3.5 rounded-2xl bg-badge-finalized-bg border border-badge-finalized-border text-badge-finalized-mint text-xs font-bold">
                A fresh verification email has been sent!
              </div>
            )}

            <div className="mt-6 p-4 rounded-2xl bg-canvas-peach border border-border-warm text-left space-y-3">
              <div className="font-badge-label text-[11px] font-bold uppercase tracking-wider text-primary">
                Local Docker Mailpit Inbox
              </div>
              <p className="text-xs text-text-muted leading-relaxed">
                In local Docker Compose, all outgoing verification emails are
                captured by Mailpit at{' '}
                <code className="px-1.5 py-0.5 bg-white rounded text-text-espresso border border-border-warm">
                  http://localhost:8025
                </code>
                .
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <a
                  href="http://localhost:8025"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white border border-border-warm text-text-espresso text-xs font-bold hover:bg-amber-warm-bg transition"
                >
                  <span>Open Mailpit Web UI (localhost:8025)</span>
                  <span className="material-symbols-outlined text-[15px]">
                    open_in_new
                  </span>
                </a>
                {devVerifyUrl && (
                  <a
                    href={devVerifyUrl}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-primary to-[#ff7347] text-white text-xs font-bold shadow-xs transition"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      verified
                    </span>
                    <span>Instant Verify (Direct Link)</span>
                  </a>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="w-full py-2.5 px-4 rounded-full border border-border-subtle bg-white hover:bg-canvas-peach text-text-espresso font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  refresh
                </span>
                <span>
                  {resending ? 'Sending...' : 'Resend Verification Email'}
                </span>
              </button>
              <Link
                href="/login"
                className="text-xs text-text-muted hover:text-primary font-semibold mt-2"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
