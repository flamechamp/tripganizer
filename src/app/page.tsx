import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user && user.emailVerifiedAt) {
    redirect('/trips');
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-surface via-canvas-cream to-surface text-text-espresso">
      <header className="border-b border-border-subtle bg-surface-card/90 backdrop-blur-xl sticky top-0 z-20 shadow-[0_4px_20px_rgba(255,90,54,0.06)]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF5A36] to-[#FFB800] flex items-center justify-center text-white shadow-[0_4px_12px_rgba(255,90,54,0.3)]">
              <span className="material-symbols-outlined text-[22px]">
                explore
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg leading-none tracking-tight text-text-espresso flex items-center gap-1.5">
                Tripganizer
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-warm-bg text-amber-700 font-badge-label font-bold uppercase tracking-wider">
                  SUNLIT
                </span>
              </span>
              <span className="font-badge-label text-[10px] text-text-muted uppercase tracking-wider mt-0.5">
                Wanderlust Studio
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/verify-email"
                className="px-5 py-2.5 rounded-full bg-amber-warm-bg border border-border-warm text-amber-900 text-xs font-bold hover:bg-amber-200 transition"
              >
                Verify Email to Continue
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-full text-xs font-bold text-text-muted hover:text-text-espresso hover:bg-canvas-peach transition"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-primary to-[#ff7347] text-white text-xs font-bold hover:from-coral-hover hover:to-primary transition shadow-[0_4px_14px_rgba(255,90,54,0.35)]"
                >
                  Get Started ✨
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-6 py-20 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-warm-bg border border-border-warm text-amber-900 font-badge-label text-xs font-bold uppercase tracking-wider mb-6 shadow-2xs">
            <span>☀️</span>
            Sunlit Wanderlust Travel Canvas
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-text-espresso tracking-tight max-w-3xl mx-auto leading-tight">
            Brainstorm Options, Finalize with One Tap &amp; Keep Backups Ready
          </h1>
          <p className="mt-5 text-base sm:text-lg text-text-muted max-w-2xl mx-auto leading-relaxed">
            Build multiple itinerary versions per trip, compare candidate options
            for transport, stays, meals, and activities, attach booking vouchers,
            and switch to the Mobile Companion on the ground.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-primary to-[#ff7347] text-white font-bold text-sm hover:from-coral-hover hover:to-primary transition shadow-[0_4px_18px_rgba(255,90,54,0.35)] hover:-translate-y-0.5"
            >
              <span>Start Planning Your Trip</span>
              <span className="material-symbols-outlined text-[18px]">
                arrow_forward
              </span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white border border-border-warm text-text-espresso font-bold text-sm hover:bg-canvas-peach transition shadow-xs"
            >
              Sign In to Existing Account
            </Link>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 pb-20 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-border-subtle shadow-[0_4px_24px_rgba(255,90,54,0.06)]">
            <div className="w-12 h-12 rounded-2xl bg-canvas-peach border border-border-warm text-primary flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-[24px]">
                stacks
              </span>
            </div>
            <h3 className="font-bold text-text-espresso text-lg mb-2">
              Multiple Plan Versions
            </h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Create &ldquo;Plan A: Family Pace&rdquo; and duplicate it into
              &ldquo;Plan B: Rainy Day Alternative&rdquo; in one click without
              losing any daily slots or booking vouchers.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-border-subtle shadow-[0_4px_24px_rgba(255,90,54,0.06)]">
            <div className="w-12 h-12 rounded-2xl bg-badge-finalized-bg border border-badge-finalized-border text-badge-finalized-mint flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-[24px]">
                verified
              </span>
            </div>
            <h3 className="font-bold text-text-espresso text-lg mb-2">
              One-Tap Finalize &amp; Backup Drawer
            </h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Brainstorm multiple ramen spots or activities per slot. Tap
              Finalize to lock your choice while archiving backups for instant
              on-the-ground swaps.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-border-subtle shadow-[0_4px_24px_rgba(255,90,54,0.06)]">
            <div className="w-12 h-12 rounded-2xl bg-teal-marine-bg border border-teal-marine-border text-secondary flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-[24px]">
                smartphone
              </span>
            </div>
            <h3 className="font-bold text-text-espresso text-lg mb-2">
              Mobile Companion &amp; PDF Export
            </h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Switch to the Cheerful Travel Companion mobile view with QR pass
              viewers and contingency runbooks, or export polished PDFs.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
