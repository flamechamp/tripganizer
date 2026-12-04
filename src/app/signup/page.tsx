'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create account.');
        setLoading(false);
        return;
      }

      if (data.verifyUrl) {
        sessionStorage.setItem('dev_verify_url', data.verifyUrl);
      }

      router.push('/verify-email');
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-surface via-canvas-cream to-surface px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl border border-border-warm/60 shadow-[0_8px_32px_rgba(255,90,54,0.08)] p-8">
        <div className="flex flex-col items-center text-center mb-8">
          <Link href="/" className="flex items-center gap-2.5 mb-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#FF5A36] to-[#FFB800] flex items-center justify-center text-white shadow-[0_4px_12px_rgba(255,90,54,0.3)]">
              <span className="material-symbols-outlined text-[24px]">
                explore
              </span>
            </div>
            <span className="font-bold text-xl tracking-tight text-text-espresso">
              Tripganizer
            </span>
          </Link>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-warm-bg text-amber-800 font-badge-label text-[10px] font-bold uppercase tracking-wider mb-2">
            Sunlit Wanderlust Studio
          </span>
          <h1 className="text-2xl font-extrabold text-text-espresso">
            Create your account ✨
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Start building structured, versioned travel itineraries
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-2xl bg-error-container/70 border border-error/30 flex items-start gap-2.5 text-on-error-container text-xs font-medium">
            <span className="material-symbols-outlined text-[18px] text-error shrink-0">
              error
            </span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <span className="material-symbols-outlined text-[18px] text-primary absolute left-3.5 top-1/2 -translate-y-1/2">
                person
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/40 text-sm text-text-espresso focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <span className="material-symbols-outlined text-[18px] text-primary absolute left-3.5 top-1/2 -translate-y-1/2">
                mail
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/40 text-sm text-text-espresso focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5">
              Password (min. 6 characters)
            </label>
            <div className="relative">
              <span className="material-symbols-outlined text-[18px] text-primary absolute left-3.5 top-1/2 -translate-y-1/2">
                lock
              </span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/40 text-sm text-text-espresso focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 rounded-full bg-gradient-to-r from-primary to-[#ff7347] hover:from-coral-hover hover:to-primary disabled:opacity-60 text-white font-bold text-sm transition flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(255,90,54,0.3)] cursor-pointer"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-border-subtle" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-3 text-text-muted font-medium">
              Or continue with
            </span>
          </div>
        </div>

        <a
          href="/api/auth/google"
          className="w-full py-2.5 px-4 rounded-full border border-border-warm bg-canvas-peach/40 hover:bg-canvas-peach text-text-espresso font-semibold text-sm transition flex items-center justify-center gap-2.5"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
            />
            <path
              fill="#34A853"
              d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09Z"
            />
            <path
              fill="#EA4335"
              d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96Z"
            />
          </svg>
          Sign up with Google
        </a>

        <p className="mt-6 text-center text-sm text-text-muted">
          Already have an account?{' '}
          <Link
            href="/login"
            className="text-primary font-bold hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
