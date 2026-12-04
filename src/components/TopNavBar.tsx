'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export interface TopNavUser {
  id?: string;
  email?: string;
  name?: string | null;
}

interface TopNavBarProps {
  user?: TopNavUser;
  onOpenSettings?: () => void;
}

export default function TopNavBar({ user, onOpenSettings }: TopNavBarProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<'PROFILE' | 'SETTINGS' | null>(
    null
  );
  const dropdownRef = useRef<HTMLDivElement>(null);

  const displayName = user?.name || 'Travel Planner';
  const displayEmail = user?.email || 'planner@tripganizer.studio';
  const initial = (user?.name || user?.email || 'T').charAt(0).toUpperCase();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [menuOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 bg-surface-card/95 backdrop-blur-xl border-b border-border-subtle/80 shadow-[0_4px_20px_rgba(255,90,54,0.06)]">
        <div className="h-16 w-full max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-4">
          {/* Left: Logo linked to home screen */}
          <Link href="/trips" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF5A36] to-[#FFB800] flex items-center justify-center shadow-[0_4px_12px_rgba(255,90,54,0.3)] group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-white text-[22px]">
                explore
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[18px] leading-none font-bold tracking-tight text-text-espresso flex items-center gap-1.5">
                Tripganizer
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-warm-bg text-amber-700 font-badge-label font-bold uppercase tracking-wider">
                  SUNLIT
                </span>
              </span>
              <span className="font-badge-label text-[10px] text-text-muted uppercase tracking-wider mt-1">
                Wanderlust Studio
              </span>
            </div>
          </Link>

          {/* Right: Clickable Profile Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2.5 pl-3 pr-2.5 py-1.5 rounded-full bg-canvas-peach/60 hover:bg-canvas-peach border border-border-warm/60 transition-all cursor-pointer"
            >
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-xs font-bold text-text-espresso leading-tight">
                  {displayName}
                </span>
                <span className="text-[11px] text-text-muted leading-tight max-w-[160px] truncate">
                  {displayEmail}
                </span>
              </div>
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-primary to-amber-sun text-white ring-2 ring-primary/25 flex items-center justify-center font-bold text-sm shadow-xs">
                {initial}
              </div>
              <span className="material-symbols-outlined text-text-muted text-[18px]">
                {menuOpen ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-border-warm/70 py-2 z-50 text-[13px] text-text-espresso"
              >
                <div className="px-4 py-2.5 border-b border-border-subtle">
                  <p className="font-bold text-text-espresso truncate">
                    {displayName}
                  </p>
                  <p className="text-xs text-text-muted truncate mt-0.5">
                    {displayEmail}
                  </p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setActiveModal('PROFILE');
                    }}
                    className="w-full px-4 py-2.5 hover:bg-canvas-peach text-left flex items-center gap-2.5 transition-colors font-medium cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-primary">
                      person
                    </span>
                    <span>Profile</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      if (onOpenSettings) {
                        onOpenSettings();
                      } else {
                        setActiveModal('SETTINGS');
                      }
                    }}
                    className="w-full px-4 py-2.5 hover:bg-canvas-peach text-left flex items-center gap-2.5 transition-colors font-medium cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-amber-600">
                      settings
                    </span>
                    <span>Settings</span>
                  </button>
                </div>

                <div className="my-1 h-px bg-border-subtle" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="w-full px-4 py-2.5 hover:bg-red-50 text-red-600 text-left flex items-center gap-2.5 transition-colors font-semibold cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    logout
                  </span>
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Profile Modal */}
      {activeModal === 'PROFILE' && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-3xl border border-border-warm/60 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-amber-sun text-white flex items-center justify-center font-bold text-base shadow-xs">
                  {initial}
                </div>
                <div>
                  <h3 className="font-bold text-text-espresso text-base">
                    Traveler Profile
                  </h3>
                  <p className="text-xs text-text-muted">
                    Tripganizer Wanderlust Studio
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-full text-text-muted hover:bg-white cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <div className="p-6 space-y-4 bg-surface-card">
              <div className="p-4 rounded-2xl bg-canvas-peach/60 border border-border-warm/70 space-y-3">
                <div>
                  <span className="block text-[11px] font-badge-label uppercase text-text-muted font-bold">
                    Full Name
                  </span>
                  <span className="text-sm font-bold text-text-espresso">
                    {displayName}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] font-badge-label uppercase text-text-muted font-bold">
                    Email Address
                  </span>
                  <span className="text-sm font-medium text-text-espresso">
                    {displayEmail}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-badge-finalized-bg border border-badge-finalized-border text-badge-finalized-mint font-badge-label text-[10px] font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">
                      verified
                    </span>
                    VERIFIED ACCOUNT
                  </span>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-5 py-2 rounded-full bg-gradient-to-r from-primary to-[#ff7347] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {activeModal === 'SETTINGS' && (
        <div
          className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-3xl border border-border-warm/60 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-amber-warm-bg text-amber-700 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">
                    settings
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-text-espresso text-base">
                    Workspace Settings
                  </h3>
                  <p className="text-xs text-text-muted">
                    Preferences &amp; Display Theme
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-full text-text-muted hover:bg-white cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <div className="p-6 space-y-4 bg-surface-card">
              <div className="p-4 rounded-2xl bg-canvas-peach/60 border border-border-warm/70 flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-text-espresso block">
                    Sunlit Wanderlust Theme
                  </span>
                  <span className="text-xs text-text-muted">
                    Warm daylight surface with coral &amp; amber accents
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-warm-bg text-amber-800 font-badge-label text-[10px] font-bold uppercase">
                  Active ☀️
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-surface-container-low/60 border border-border-subtle flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-text-espresso block">
                    Automatic Backup Archiving
                  </span>
                  <span className="text-xs text-text-muted">
                    Keep unchosen candidates in the Day Backup Drawer
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-badge-finalized-bg text-badge-finalized-mint font-badge-label text-[10px] font-bold uppercase">
                  Enabled
                </span>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-5 py-2 rounded-full bg-gradient-to-r from-primary to-[#ff7347] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

