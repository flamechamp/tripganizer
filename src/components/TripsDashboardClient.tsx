'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatDateRange } from '@/lib/utils';
import TopNavBar from './TopNavBar';

export interface TripSummary {
  id: string;
  title: string;
  destination: string;
  isOpenPeriod: boolean;
  startDate: string | null;
  endDate: string | null;
  durationDays: number;
  openPeriodLabel: string;
  notes: string | null;
  createdAt: string;
  plans: Array<{
    id: string;
    name: string;
    isPrimary: boolean;
    _count: { days: number };
  }>;
  metrics?: {
    transitCount: number;
    transitFinalized: number;
    lodgingCount: number;
    diningCount: number;
    diningFinalized: number;
    activityCount: number;
    totalFinalized: number;
    totalBackups: number;
    totalPending: number;
  };
}

interface Props {
  user: {
    id: string;
    email: string;
    name: string | null;
  };
  initialTrips: TripSummary[];
}

type FilterTab = 'ALL' | 'UPCOMING' | 'OPEN' | 'PAST';
type SortMode = 'DEPARTURE' | 'CREATED' | 'DURATION';

const DESTINATION_THUMBNAILS: Array<{
  keywords: string[];
  code: string;
  image: string;
}> = [
  {
    keywords: ['japan', 'tokyo', 'kyoto', 'osaka', 'shibuya', 'honshu', 'hokkaido'],
    code: 'JPN',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDl0GtpPsUm5clN0AksoHm9tF1C_cMYTo2Rre2lRFvYuJmj2IY1IyAAUEyqN6QNycQakJCQZ_JX0-QWtYvIHqHnyxPSYCEGXHgY2ix0FT6e2XrPFjq3l3sviV2mVQO8uiNvkJxRjCrAVp1Hn2poJuPbicU0ZxPmE82zgdcJLVh8SdMRE--aS0pdohPZcrkHvLEV30FMA25Plrvl2mdVR_0qOTO1t1iEU-p7C7D4MIU',
  },
  {
    keywords: ['italy', 'amalfi', 'rome', 'positano', 'salerno', 'florence', 'venice'],
    code: 'ITA',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDTbkQSRBwAjICLv5Ct2wezOoz_TsM2A1l_Hzn2aCisGQoGiPuEJXp8q8aEBSlOxvZSK8TULYKPAZxXamU-5jTptyixpZ03CR1jc9zn1q8MQ_hsb3dPwBAfaQVZE82KsiuoPsIJBJmsukwGYHLH4W-NRQhfapoMtjgglgS29vV3-JARiBX_wLiEllyIFz7Dhl4BpPdjMj1WT2XTbkFPP-yxlr7gIgGcHsnmc8gcFRg',
  },
  {
    keywords: ['swiss', 'switzerland', 'alps', 'zurich', 'grindelwald', 'bern', 'zermatt'],
    code: 'CHE',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAT9_Z7Ix1qcsMyBC999lIbJWvYGO9V7b70mrB2oWH-GB2Q4wueo4K5gjxZCXdMJT_GQHDQuv0AKjqUmiX8RhrJul1yJWJcH_NnE8tVAaFM1CwSulyJOg6NczzTta0w0F8nr5Fe1joyNCz9y_ptcSRBtPofWrWwsijOqZyJGrQt7JP8YQsHvzv1bYh7F3f_1WCDQbdbF7NybAQ62XOIDRuYf7m_B53pgXWaU0VkXhw',
  },
  {
    keywords: ['bali', 'ubud', 'indonesia', 'canggu', 'jakarta', 'lombok'],
    code: 'IDN',
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDUjHZ9baWpbGj1-nSvuzLT6urnBD_yB6VN900kVF-YK3gu73qRTYoWTgm97kgNZRUVOdzEZgm5g1G0BsexKJMtbCnS8hagsm8Oib_rZ4xvY9r8mp2cUAqPCgbuN076HkvmQ4MO0e-PWeShTJI90xU7dixCZcUz7E5oEFkJ4GflSQKfChVhtPCq9dWki8WwOVUgv7cNycGP53Ebkj67yqqEbn92RmbqWtI5H49YmmA',
  },
];

function getTripVisual(destination: string, title: string, index: number) {
  const combined = `${destination} ${title}`.toLowerCase();
  for (const item of DESTINATION_THUMBNAILS) {
    if (item.keywords.some((k) => combined.includes(k))) {
      return item;
    }
  }
  const fallback = DESTINATION_THUMBNAILS[index % DESTINATION_THUMBNAILS.length];
  const cleanCode =
    destination
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 3)
      .toUpperCase() || fallback.code;
  return {
    code: cleanCode,
    image: fallback.image,
  };
}

export default function TripsDashboardClient({ user, initialTrips }: Props) {
  const router = useRouter();
  const [trips, setTrips] = useState<TripSummary[]>(initialTrips);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('DEPARTURE');
  const [openMenuTripId, setOpenMenuTripId] = useState<string | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // New Trip Form State
  const [destination, setDestination] = useState('');
  const [title, setTitle] = useState('');
  const [isOpenPeriod, setIsOpenPeriod] = useState(false);
  const [startDate, setStartDate] = useState('2026-12-10');
  const [endDate, setEndDate] = useState('2026-12-18');
  const [durationDays, setDurationDays] = useState(5);
  const [openPeriodLabel, setOpenPeriodLabel] = useState('Open');
  const [notes, setNotes] = useState('');
  const [blueprintMode, setBlueprintMode] = useState<'BLANK' | 'JAPAN'>('BLANK');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const todayIso = new Date().toISOString().split('T')[0];

  const counts = {
    all: trips.length,
    upcoming: trips.filter(
      (t) => !t.isOpenPeriod && (!t.endDate || t.endDate >= todayIso)
    ).length,
    open: trips.filter((t) => t.isOpenPeriod).length,
    past: trips.filter(
      (t) => !t.isOpenPeriod && Boolean(t.endDate && t.endDate < todayIso)
    ).length,
  };

  const calculatedFixedDays = React.useMemo(() => {
    if (!startDate || !endDate) return 1;
    const s = new Date(startDate);
    const e = new Date(endDate);
    const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(1, diff);
  }, [startDate, endDate]);

  const filteredTrips = trips
    .filter((t) => {
      if (activeFilter === 'OPEN' && !t.isOpenPeriod) return false;
      if (
        activeFilter === 'UPCOMING' &&
        (t.isOpenPeriod || (t.endDate && t.endDate < todayIso))
      ) {
        return false;
      }
      if (
        activeFilter === 'PAST' &&
        (t.isOpenPeriod || !t.endDate || t.endDate >= todayIso)
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const hay = `${t.title} ${t.destination} ${t.notes || ''} ${t.openPeriodLabel || ''} ${t.plans.map((p) => p.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortMode === 'DURATION') {
        return b.durationDays - a.durationDays;
      }
      if (sortMode === 'DEPARTURE') {
        const da = a.startDate || '9999-12-31';
        const db = b.startDate || '9999-12-31';
        return da.localeCompare(db);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

  async function handleCreateTrip(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setCreating(true);

    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          destination,
          title: title.trim() || `Trip to ${destination.trim()}`,
          isOpenPeriod,
          startDate: isOpenPeriod ? null : startDate,
          endDate: isOpenPeriod ? null : endDate,
          durationDays: isOpenPeriod ? durationDays : calculatedFixedDays,
          openPeriodLabel: openPeriodLabel || 'Open',
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Failed to create trip.');
        setCreating(false);
        return;
      }

      setShowNewModal(false);
      router.push(`/trips/${data.trip.id}`);
      router.refresh();
    } catch {
      setFormError('Network error. Please try again.');
      setCreating(false);
    }
  }

  async function handleDeleteTrip(tripId: string, tripTitle: string) {
    setOpenMenuTripId(null);
    if (
      !window.confirm(
        `Delete "${tripTitle}" and all of its plans and options? This cannot be undone.`
      )
    ) {
      return;
    }

    const res = await fetch(`/api/trips/${tripId}`, { method: 'DELETE' });
    if (res.ok) {
      setTrips((prev) => prev.filter((t) => t.id !== tripId));
    }
  }

  function openModalWithPreset(preset?: 'JAPAN') {
    setFormError(null);
    if (preset === 'JAPAN') {
      setDestination('Tokyo & Kyoto, Japan');
      setTitle('Tokyo & Kyoto Exploration');
      setIsOpenPeriod(false);
      setStartDate('2026-12-10');
      setEndDate('2026-12-18');
      setBlueprintMode('JAPAN');
      setNotes('Honshu cultural & culinary route across Kanto & Kansai.');
    } else {
      setBlueprintMode('BLANK');
    }
    setShowNewModal(true);
  }

  return (
    <div
      className="min-h-screen flex flex-col bg-background text-on-surface"
      onClick={() => {
        if (openMenuTripId) setOpenMenuTripId(null);
      }}
    >
      {/* Fixed Sunlit Header */}
      <TopNavBar user={user} />

      {/* Main Content */}
      <main className="flex-1 w-full pt-16 bg-gradient-to-b from-surface via-canvas-cream to-surface">
        <section className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-8 flex flex-col gap-8">
          {/* Hero Header Row */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-2">
            <div className="flex flex-col gap-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                <span className="font-badge-label text-[11px] text-primary font-bold uppercase tracking-wider">
                  Sunlit Workspace
                </span>
                <span className="text-text-muted/40">/</span>
                <span className="text-xs text-text-muted font-medium">
                  Central Directory
                </span>
              </div>
              <h1 className="text-[32px] leading-[40px] text-text-espresso tracking-tight font-extrabold flex items-center gap-2">
                My Trips <span className="text-2xl">✨</span>
              </h1>
              <p className="text-[14px] leading-[20px] text-text-muted">
                Manage your multi-day journeys, plan variations, and booking
                archives with sunny clarity &amp; wanderlust warmth.
              </p>
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
              <div className="relative flex-1 sm:w-72">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-[19px]">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search destination, tags, notes..."
                  className="w-full h-11 pl-10 pr-4 bg-surface-card rounded-full text-[13px] text-text-espresso border border-border-subtle shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition-all placeholder:text-text-muted/70"
                />
              </div>
              <button
                type="button"
                onClick={() => openModalWithPreset()}
                className="h-11 px-6 bg-gradient-to-r from-primary to-[#ff7347] text-white rounded-full text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-[0_4px_16px_rgba(255,90,54,0.3)] hover:shadow-[0_6px_20px_rgba(255,90,54,0.45)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  add_circle
                </span>
                <span>New Trip</span>
              </button>
            </div>
          </div>

          {/* Filter Tabs & Sort Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 p-1.5 bg-canvas-peach/80 border border-border-warm/50 rounded-full overflow-x-auto shadow-inner">
              <button
                type="button"
                onClick={() => setActiveFilter('ALL')}
                className={`px-4 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                  activeFilter === 'ALL'
                    ? 'font-bold bg-white text-text-espresso shadow-xs'
                    : 'font-medium text-text-muted hover:text-text-espresso'
                }`}
              >
                All Trips{' '}
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-canvas-peach text-primary text-[11px] font-mono-metric font-bold">
                  {counts.all}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveFilter('UPCOMING')}
                className={`px-4 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                  activeFilter === 'UPCOMING'
                    ? 'font-bold bg-white text-text-espresso shadow-xs'
                    : 'font-medium text-text-muted hover:text-text-espresso'
                }`}
              >
                Upcoming{' '}
                <span className="ml-1 text-emerald-600 font-mono-metric font-bold">
                  {counts.upcoming}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveFilter('OPEN')}
                className={`px-4 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                  activeFilter === 'OPEN'
                    ? 'font-bold bg-white text-text-espresso shadow-xs'
                    : 'font-medium text-text-muted hover:text-text-espresso'
                }`}
              >
                Open Period{' '}
                <span className="ml-1 text-amber-600 font-mono-metric font-bold">
                  {counts.open}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveFilter('PAST')}
                className={`px-4 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                  activeFilter === 'PAST'
                    ? 'font-bold bg-white text-text-espresso shadow-xs'
                    : 'font-medium text-text-muted hover:text-text-espresso'
                }`}
              >
                Past Trips{' '}
                <span className="ml-1 text-text-muted font-mono-metric font-bold">
                  {counts.past}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2 self-end md:self-auto">
              <span className="text-xs text-text-muted font-medium">Sort:</span>
              <button
                type="button"
                onClick={() =>
                  setSortMode((prev) =>
                    prev === 'DEPARTURE'
                      ? 'CREATED'
                      : prev === 'CREATED'
                      ? 'DURATION'
                      : 'DEPARTURE'
                  )
                }
                className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-border-subtle shadow-xs text-xs text-text-espresso hover:border-border-warm transition-all cursor-pointer"
              >
                <span className="font-semibold">
                  {sortMode === 'DEPARTURE'
                    ? 'Departure Date'
                    : sortMode === 'CREATED'
                    ? 'Recently Added'
                    : 'Trip Duration'}
                </span>
                <span className="material-symbols-outlined text-[16px] text-primary">
                  swap_vert
                </span>
              </button>
            </div>
          </div>

          {/* Trips Grid */}
          {filteredTrips.length === 0 ? (
            <div className="bg-white/95 rounded-3xl border border-dashed border-border-warm p-12 text-center shadow-[0_4px_24px_rgba(255,90,54,0.05)]">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary/15 to-amber-warm-bg text-primary flex items-center justify-center mx-auto mb-4 shadow-inner">
                <span className="material-symbols-outlined text-[28px]">
                  travel_explore
                </span>
              </div>
              <h3 className="text-xl font-bold text-text-espresso">
                No journeys found in this sunlit view
              </h3>
              <p className="text-sm text-text-muted mt-1.5 max-w-md mx-auto">
                Start planning a fixed-date vacation or an open-period multi-day
                itinerary with candidate brainstorming and instant backup swaps.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openModalWithPreset()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-primary to-[#ff7347] text-white text-sm font-bold shadow-[0_4px_16px_rgba(255,90,54,0.3)] hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    add_circle
                  </span>
                  Create Your First Trip
                </button>
                <button
                  type="button"
                  onClick={() => openModalWithPreset('JAPAN')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-canvas-peach border border-border-warm text-text-espresso text-sm font-bold hover:bg-amber-warm-bg/70 transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    auto_awesome
                  </span>
                  Try Japan 9-Day Blueprint
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-6">
              {filteredTrips.map((trip, idx) => {
                const visual = getTripVisual(trip.destination, trip.title, idx);
                const isPast =
                  !trip.isOpenPeriod &&
                  Boolean(trip.endDate && trip.endDate < todayIso);
                const m = trip.metrics || {
                  transitCount: 0,
                  transitFinalized: 0,
                  lodgingCount: 0,
                  diningCount: 0,
                  diningFinalized: 0,
                  activityCount: 0,
                  totalFinalized: 0,
                  totalBackups: 0,
                  totalPending: 0,
                };
                const primaryPlanId = trip.plans[0]?.id;

                return (
                  <article
                    key={trip.id}
                    className={`xl:col-span-6 bg-white/95 rounded-2xl p-6 shadow-[0_4px_24px_rgba(255,90,54,0.06)] border border-border-subtle/80 flex flex-col justify-between gap-5 transition-all hover:-translate-y-1 hover:shadow-[0_12px_32px_rgba(255,90,54,0.12)] hover:border-border-warm relative ${
                      isPast ? 'opacity-90' : ''
                    }`}
                  >
                    <div className="flex flex-col gap-4">
                      {/* Card Top Badges + Context Menu */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {trip.isOpenPeriod ? (
                            <span className="px-3 py-1 rounded-full bg-amber-warm-bg text-amber-800 border border-amber-300 font-badge-label text-[11px] uppercase font-bold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              Open Period
                            </span>
                          ) : isPast ? (
                            <span className="px-3 py-1 rounded-full bg-stone-100 text-stone-600 border border-stone-200 font-badge-label text-[11px] uppercase font-bold">
                              Past Trip
                            </span>
                          ) : m.totalPending > 0 ? (
                            <span className="px-3 py-1 rounded-full bg-orange-50 text-primary border border-orange-200/80 font-badge-label text-[11px] uppercase font-bold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                              Planning
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-badge-label text-[11px] uppercase font-bold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              Upcoming
                            </span>
                          )}

                          <span className="px-3 py-1 rounded-full bg-canvas-peach text-text-espresso font-mono-metric text-[12px] font-semibold">
                            {trip.isOpenPeriod
                              ? `Duration: ${trip.durationDays} Days`
                              : `${trip.durationDays} ${
                                  trip.durationDays === 1 ? 'Day' : 'Days'
                                }`}
                          </span>

                          {trip.isOpenPeriod ? (
                            <span className="px-3 py-1 rounded-full bg-surface-container-low text-text-espresso border border-border-subtle text-xs font-medium">
                              Target: {trip.openPeriodLabel || 'Open Window'}
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full bg-orange-50/80 text-primary border border-orange-200/60 text-xs font-medium flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">
                                calendar_today
                              </span>
                              {formatDateRange(trip.startDate, trip.endDate)}
                            </span>
                          )}
                        </div>

                        {/* Context Menu Trigger */}
                        <div
                          className="relative"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuTripId((prev) =>
                                prev === trip.id ? null : trip.id
                              )
                            }
                            className="p-1.5 rounded-full hover:bg-canvas-peach text-text-muted hover:text-text-espresso transition-colors cursor-pointer"
                            title="Trip actions"
                          >
                            <span className="material-symbols-outlined text-[20px]">
                              more_vert
                            </span>
                          </button>

                          {openMenuTripId === trip.id && (
                            <div className="absolute right-0 top-9 z-30 bg-white rounded-2xl shadow-xl border border-border-warm/60 py-2 w-52 flex flex-col text-[13px] text-text-espresso">
                              <Link
                                href={`/trips/${trip.id}`}
                                className="px-4 py-2 hover:bg-canvas-peach text-left flex items-center gap-2.5 transition-colors font-medium"
                              >
                                <span className="material-symbols-outlined text-[18px] text-primary">
                                  edit_calendar
                                </span>
                                Open Itinerary Canvas
                              </Link>
                              {primaryPlanId && (
                                <a
                                  href={`/api/trips/${trip.id}/plans/${primaryPlanId}/pdf`}
                                  className="px-4 py-2 hover:bg-canvas-peach text-left flex items-center gap-2.5 transition-colors font-medium"
                                >
                                  <span className="material-symbols-outlined text-[18px] text-secondary">
                                    picture_as_pdf
                                  </span>
                                  Export PDF Canvas
                                </a>
                              )}
                              <div className="my-1.5 h-px bg-border-subtle" />
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteTrip(trip.id, trip.title)
                                }
                                className="px-4 py-2 hover:bg-red-50 text-red-600 text-left flex items-center gap-2.5 transition-colors font-semibold cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  delete
                                </span>
                                Delete Trip
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Thumbnail + Title + Active Plans */}
                      <div className="flex flex-col sm:flex-row gap-4">
                        <Link
                          href={`/trips/${trip.id}`}
                          className="relative w-full sm:w-36 h-28 rounded-2xl overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.08)] shrink-0 block"
                        >
                          <img
                            src={visual.image}
                            alt={trip.destination}
                            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                          />
                          <div className="absolute bottom-1.5 left-1.5 px-2.5 py-0.5 rounded-full bg-primary/90 backdrop-blur-xs text-white font-badge-label text-[10px] font-bold shadow-xs">
                            {visual.code}
                          </div>
                        </Link>

                        <div className="flex flex-col justify-between gap-2 min-w-0 flex-1">
                          <div>
                            <Link href={`/trips/${trip.id}`}>
                              <h2 className="text-[22px] leading-[30px] text-text-espresso truncate font-bold hover:text-primary transition-colors">
                                {trip.title}
                              </h2>
                            </Link>
                            <div className="flex items-center gap-1 mt-0.5">
                              <span className="material-symbols-outlined text-[16px] text-primary">
                                location_on
                              </span>
                              <span className="text-[13px] text-text-muted truncate">
                                {trip.destination}
                              </span>
                            </div>
                            {trip.notes && (
                              <p className="text-xs text-text-muted/90 truncate mt-1">
                                {trip.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs text-text-espresso font-bold">
                              {trip.plans.length}{' '}
                              {trip.plans.length === 1
                                ? 'Plan Active:'
                                : 'Plans Active:'}
                            </span>
                            {trip.plans.slice(0, 2).map((plan, pIdx) => (
                              <span
                                key={plan.id}
                                className={`px-2.5 py-0.5 rounded-full text-xs ${
                                  pIdx === 0
                                    ? 'bg-canvas-peach border border-border-warm/60 text-text-espresso font-semibold'
                                    : 'bg-surface-container-low text-text-muted'
                                }`}
                              >
                                {plan.name}
                              </span>
                            ))}
                            {trip.plans.length > 2 && (
                              <span className="px-2 py-0.5 rounded-full bg-surface-container-low text-text-muted text-xs">
                                +{trip.plans.length - 2} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Category Metrics Grid OR Open Period Banner */}
                      {trip.isOpenPeriod ? (
                        <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-warm-bg/60 to-canvas-peach/80 border border-border-warm/70 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0 text-amber-600">
                              <span className="material-symbols-outlined text-[20px]">
                                lightbulb
                              </span>
                            </div>
                            <span className="text-[13px] text-text-espresso font-medium">
                              Dates unassigned ({trip.openPeriodLabel}). Plan is
                              ready to lock when flights confirm.
                            </span>
                          </div>
                          <Link
                            href={`/trips/${trip.id}`}
                            className="px-3.5 py-1.5 rounded-full bg-white text-primary hover:bg-primary hover:text-white text-xs font-bold shadow-xs border border-border-warm transition-all flex items-center gap-1 shrink-0"
                          >
                            <span>Set Dates</span>
                            <span className="material-symbols-outlined text-[14px]">
                              event
                            </span>
                          </Link>
                        </div>
                      ) : (
                        <div className="grid grid-cols-4 gap-2 pt-1">
                          <div className="flex flex-col p-2.5 rounded-xl bg-teal-marine-bg border border-teal-marine-border/60">
                            <span className="font-badge-label text-[10px] uppercase text-secondary font-bold">
                              Transit
                            </span>
                            <span className="font-mono-metric text-[13px] text-text-espresso font-bold mt-0.5">
                              {m.transitCount > 0
                                ? `${m.transitFinalized}/${m.transitCount} booked`
                                : '0 slots'}
                            </span>
                          </div>
                          <div className="flex flex-col p-2.5 rounded-xl bg-badge-activity-bg border border-badge-activity-border/60">
                            <span className="font-badge-label text-[10px] uppercase text-badge-activity-violet font-bold">
                              Lodging
                            </span>
                            <span className="font-mono-metric text-[13px] text-text-espresso font-bold mt-0.5">
                              {m.lodgingCount}{' '}
                              {m.lodgingCount === 1 ? 'stay' : 'stays'}
                            </span>
                          </div>
                          <div className="flex flex-col p-2.5 rounded-xl bg-amber-warm-bg/70 border border-amber-300/60">
                            <span className="font-badge-label text-[10px] uppercase text-amber-700 font-bold">
                              Dining
                            </span>
                            <span className="font-mono-metric text-[13px] text-text-espresso font-bold mt-0.5">
                              {m.diningFinalized > 0
                                ? `${m.diningFinalized} locked`
                                : `${m.diningCount} meals`}
                            </span>
                          </div>
                          <div className="flex flex-col p-2.5 rounded-xl bg-badge-food-bg border border-badge-food-border">
                            <span className="font-badge-label text-[10px] uppercase text-primary font-bold">
                              Activities
                            </span>
                            <span className="font-mono-metric text-[13px] text-text-espresso font-bold mt-0.5">
                              {m.activityCount}{' '}
                              {m.activityCount === 1 ? 'site' : 'sites'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Card Footer */}
                    <div className="flex items-center justify-between pt-3 border-t border-border-subtle/60">
                      <div className="flex items-center gap-2 text-xs text-text-muted">
                        <span className="flex items-center gap-1 text-emerald-600 font-bold">
                          <span className="material-symbols-outlined text-[16px]">
                            check_circle
                          </span>
                          {m.totalFinalized} Finalized
                        </span>
                        <span className="text-text-muted/40">•</span>
                        <span className="flex items-center gap-1 text-text-muted font-medium">
                          <span className="material-symbols-outlined text-[16px]">
                            inventory_2
                          </span>
                          {m.totalBackups} Backups
                        </span>
                        {m.totalPending > 0 && (
                          <>
                            <span className="text-text-muted/40">•</span>
                            <span className="text-amber-600 font-semibold">
                              {m.totalPending} Brainstorming
                            </span>
                          </>
                        )}
                      </div>

                      <Link
                        href={`/trips/${trip.id}`}
                        className="px-5 py-2 rounded-full bg-gradient-to-r from-primary to-[#ff7347] text-white text-xs font-bold shadow-[0_4px_14px_rgba(255,90,54,0.3)] hover:shadow-[0_6px_18px_rgba(255,90,54,0.45)] hover:-translate-y-0.5 transition-all flex items-center gap-1.5"
                      >
                        <span>Open Canvas</span>
                        <span className="material-symbols-outlined text-[16px]">
                          arrow_forward
                        </span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Quick Insights & Starter Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-2">
            <div
              onClick={() => openModalWithPreset()}
              className="bg-white rounded-2xl p-4 shadow-[0_4px_20px_rgba(255,90,54,0.05)] border border-border-subtle/80 flex items-center justify-between gap-4 hover:border-border-warm transition-all group cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-13 h-13 p-3 rounded-2xl bg-gradient-to-tr from-cyan-500/15 to-teal-400/20 text-secondary flex items-center justify-center shadow-inner">
                  <span className="material-symbols-outlined text-[26px]">
                    map
                  </span>
                </div>
                <div>
                  <h3 className="text-[18px] text-text-espresso font-bold group-hover:text-primary transition-colors">
                    Explore Locations
                  </h3>
                  <p className="text-[13px] text-text-muted">
                    Start a custom multi-city itinerary
                  </p>
                </div>
              </div>
              <div className="w-9 h-9 rounded-full bg-canvas-peach group-hover:bg-primary group-hover:text-white text-text-muted flex items-center justify-center transition-all">
                <span className="material-symbols-outlined text-[20px]">
                  chevron_right
                </span>
              </div>
            </div>

            <div
              onClick={() => openModalWithPreset('JAPAN')}
              className="bg-white rounded-2xl p-4 shadow-[0_4px_20px_rgba(255,90,54,0.05)] border border-border-subtle/80 flex items-center justify-between gap-4 hover:border-border-warm transition-all group cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-13 h-13 p-3 rounded-2xl bg-gradient-to-tr from-violet-500/15 to-purple-400/20 text-badge-activity-violet flex items-center justify-center shadow-inner">
                  <span className="material-symbols-outlined text-[26px]">
                    dataset
                  </span>
                </div>
                <div>
                  <h3 className="text-[18px] text-text-espresso font-bold group-hover:text-primary transition-colors">
                    Starter Blueprints
                  </h3>
                  <p className="text-[13px] text-text-muted">
                    Launch with prefilled Japan 9-day dates
                  </p>
                </div>
              </div>
              <div className="w-9 h-9 rounded-full bg-canvas-peach group-hover:bg-primary group-hover:text-white text-text-muted flex items-center justify-center transition-all">
                <span className="material-symbols-outlined text-[20px]">
                  chevron_right
                </span>
              </div>
            </div>

            <div
              onClick={() => setActiveFilter('PAST')}
              className="bg-white rounded-2xl p-4 shadow-[0_4px_20px_rgba(255,90,54,0.05)] border border-border-subtle/80 flex items-center justify-between gap-4 hover:border-border-warm transition-all group cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-13 h-13 p-3 rounded-2xl bg-gradient-to-tr from-amber-500/15 to-orange-400/20 text-amber-600 flex items-center justify-center shadow-inner">
                  <span className="material-symbols-outlined text-[26px]">
                    backup_table
                  </span>
                </div>
                <div>
                  <h3 className="text-[18px] text-text-espresso font-bold group-hover:text-primary transition-colors">
                    Archive Vault
                  </h3>
                  <p className="text-[13px] text-text-muted">
                    Manage completed plans &amp; notes
                  </p>
                </div>
              </div>
              <div className="w-9 h-9 rounded-full bg-canvas-peach group-hover:bg-primary group-hover:text-white text-text-muted flex items-center justify-center transition-all">
                <span className="material-symbols-outlined text-[20px]">
                  chevron_right
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Sunlit Footer */}
      <footer className="w-full bg-surface-card py-8 border-t border-border-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-amber-sun flex items-center justify-center text-white">
              <span className="material-symbols-outlined text-[18px]">
                explore
              </span>
            </div>
            <span className="text-[13px] text-text-muted font-medium">
              © 2026 Tripganizer Studio. Sunlit Wanderlust Travel Canvas.
            </span>
          </div>
          <div className="flex items-center gap-6 text-[13px] text-text-muted">
            <button
              type="button"
              onClick={() => openModalWithPreset()}
              className="hover:text-primary transition-colors cursor-pointer"
            >
              New Trip
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('ALL')}
              className="hover:text-primary transition-colors cursor-pointer"
            >
              All Journeys
            </button>
          </div>
        </div>
      </footer>

      {/* Create New Trip Modal Overlay (Stitch Sunlit Design) */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-border-warm/60 flex flex-col max-h-[92vh] overflow-hidden"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary to-amber-sun flex items-center justify-center text-white shadow-[0_4px_12px_rgba(255,90,54,0.3)]">
                  <span className="material-symbols-outlined text-[22px]">
                    add_location_alt
                  </span>
                </div>
                <div>
                  <h2 className="text-[18px] text-text-espresso font-bold">
                    Create New Trip
                  </h2>
                  <p className="text-xs text-text-muted">
                    Initialize itinerary canvas and primary plan
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-2 rounded-full text-text-muted hover:bg-white hover:text-text-espresso transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            <form
              onSubmit={handleCreateTrip}
              className="flex flex-col flex-1 overflow-hidden"
            >
              <div className="p-6 overflow-y-auto flex flex-col gap-5 bg-surface-card">
                {formError && (
                  <div className="p-3.5 rounded-2xl bg-error-container/70 border border-error/30 flex items-start gap-2.5 text-on-error-container text-xs font-medium">
                    <span className="material-symbols-outlined text-[18px] text-error shrink-0">
                      error
                    </span>
                    <span>{formError}</span>
                  </div>
                )}

                {/* Destination field with unique constraint validation hint */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="destination-input"
                      className="text-sm text-text-espresso font-bold"
                    >
                      Destination Name or Region
                    </label>
                    <span className="font-badge-label text-[11px] uppercase text-primary font-bold">
                      Required
                    </span>
                  </div>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-primary text-[20px]">
                      pin_drop
                    </span>
                    <input
                      id="destination-input"
                      type="text"
                      required
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="e.g. Tokyo & Kyoto, Japan"
                      className="w-full h-12 pl-11 pr-4 rounded-2xl bg-canvas-peach/50 text-text-espresso text-[13px] border border-border-warm/70 shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="flex items-center gap-2 p-3 rounded-2xl bg-amber-warm-bg/70 border border-amber-300/70 text-amber-900 text-xs">
                    <span className="material-symbols-outlined text-amber-600 text-[18px]">
                      info
                    </span>
                    <span>
                      Uniqueness policy: Trip destination + scheduled period
                      combination must be distinct.
                    </span>
                  </div>
                </div>

                {/* Period Mode Toggle */}
                <div className="flex flex-col gap-2">
                  <label className="text-sm text-text-espresso font-bold">
                    Period Mode
                  </label>
                  <div className="grid grid-cols-2 p-1.5 rounded-full bg-canvas-peach/80 border border-border-warm/60 gap-1">
                    <button
                      type="button"
                      onClick={() => setIsOpenPeriod(false)}
                      className={`py-2 rounded-full text-xs text-center transition-all cursor-pointer ${
                        !isOpenPeriod
                          ? 'font-bold bg-white text-text-espresso shadow-xs'
                          : 'font-medium text-text-muted hover:text-text-espresso'
                      }`}
                    >
                      Fixed Dates
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsOpenPeriod(true)}
                      className={`py-2 rounded-full text-xs text-center transition-all cursor-pointer ${
                        isOpenPeriod
                          ? 'font-bold bg-white text-text-espresso shadow-xs'
                          : 'font-medium text-text-muted hover:text-text-espresso'
                      }`}
                    >
                      Open Period
                    </button>
                  </div>

                  {!isOpenPeriod ? (
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-text-muted font-medium">
                            Start Date
                          </span>
                          <input
                            type="date"
                            required
                            value={startDate}
                            onChange={(e) => {
                              setStartDate(e.target.value);
                              if (endDate < e.target.value) {
                                setEndDate(e.target.value);
                              }
                            }}
                            className="h-11 px-3.5 rounded-2xl bg-canvas-peach/50 border border-border-warm/60 text-text-espresso text-[13px] shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-text-muted font-medium">
                            End Date
                          </span>
                          <input
                            type="date"
                            required
                            min={startDate}
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="h-11 px-3.5 rounded-2xl bg-canvas-peach/50 border border-border-warm/60 text-text-espresso text-[13px] shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-orange-50 border border-orange-200/70 text-primary text-xs mt-1">
                        <span className="flex items-center gap-1.5 font-medium">
                          <span className="material-symbols-outlined text-[18px]">
                            schedule
                          </span>
                          Calculated Span:
                        </span>
                        <span className="font-mono-metric text-[13px] font-bold text-text-espresso">
                          {calculatedFixedDays}{' '}
                          {calculatedFixedDays === 1 ? 'Day' : 'Days'} /{' '}
                          {Math.max(0, calculatedFixedDays - 1)}{' '}
                          {calculatedFixedDays - 1 === 1 ? 'Night' : 'Nights'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-text-muted font-medium">
                          Target Duration
                        </span>
                        <div className="flex items-center rounded-2xl bg-canvas-peach/50 border border-border-warm/60 h-11 px-2 shadow-xs">
                          <button
                            type="button"
                            onClick={() =>
                              setDurationDays((d) => Math.max(1, d - 1))
                            }
                            className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center text-text-espresso transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              remove
                            </span>
                          </button>
                          <span className="flex-1 text-center font-mono-metric text-[13px] font-bold text-text-espresso">
                            {durationDays} {durationDays === 1 ? 'Day' : 'Days'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDurationDays((d) => Math.min(60, d + 1))
                            }
                            className="w-8 h-8 rounded-full hover:bg-white flex items-center justify-center text-text-espresso transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              add
                            </span>
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-text-muted font-medium">
                          Season / Window Label
                        </span>
                        <input
                          type="text"
                          value={openPeriodLabel}
                          onChange={(e) => setOpenPeriodLabel(e.target.value)}
                          placeholder="e.g. Cherry Blossom Season 2027"
                          className="h-11 px-3.5 rounded-2xl bg-canvas-peach/50 border border-border-warm/60 text-text-espresso text-[13px] shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Trip Title & Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="trip-title-input"
                      className="text-sm text-text-espresso font-bold"
                    >
                      Trip Title (Optional)
                    </label>
                    <input
                      id="trip-title-input"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder={
                        destination
                          ? `Trip to ${destination}`
                          : 'e.g. Tokyo & Kyoto Exploration'
                      }
                      className="h-11 px-3.5 rounded-2xl bg-canvas-peach/50 border border-border-warm/60 text-text-espresso text-[13px] shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="trip-notes-input"
                      className="text-sm text-text-espresso font-bold"
                    >
                      Workspace Notes (Optional)
                    </label>
                    <input
                      id="trip-notes-input"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. Family pace, JR Pass..."
                      className="h-11 px-3.5 rounded-2xl bg-canvas-peach/50 border border-border-warm/60 text-text-espresso text-[13px] shadow-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all"
                    />
                  </div>
                </div>

                {/* Blueprint Starter toggle */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm text-text-espresso font-bold">
                    Blueprint Starter (Optional)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setBlueprintMode('BLANK')}
                      className={`p-3.5 rounded-2xl text-left flex flex-col gap-1 transition-all cursor-pointer ${
                        blueprintMode === 'BLANK'
                          ? 'bg-canvas-peach/80 border-2 border-primary/50 shadow-xs'
                          : 'bg-white border border-border-subtle hover:border-border-warm'
                      }`}
                    >
                      <span className="text-xs font-bold text-text-espresso">
                        Blank Slate Canvas
                      </span>
                      <span className="text-xs text-text-muted">
                        Empty multi-slot day timeline
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBlueprintMode('JAPAN');
                        if (!destination)
                          setDestination('Tokyo & Kyoto, Japan');
                        if (!title) setTitle('Tokyo & Kyoto Exploration');
                      }}
                      className={`p-3.5 rounded-2xl text-left flex flex-col gap-1 transition-all cursor-pointer ${
                        blueprintMode === 'JAPAN'
                          ? 'bg-canvas-peach/80 border-2 border-primary/50 shadow-xs'
                          : 'bg-white border border-border-subtle hover:border-border-warm'
                      }`}
                    >
                      <span className="text-xs font-bold text-text-espresso">
                        Japan 7-10 Day Blueprint
                      </span>
                      <span className="text-xs text-text-muted">
                        Prefilled Tokyo &amp; Kyoto settings
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-canvas-cream border-t border-border-warm/60 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="h-11 px-5 rounded-full bg-white text-text-espresso border border-border-subtle text-[13px] font-bold hover:bg-canvas-peach transition-colors shadow-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="h-11 px-6 rounded-full bg-gradient-to-r from-primary to-[#ff7347] text-white text-[13px] font-bold hover:from-coral-hover hover:to-primary shadow-[0_4px_16px_rgba(255,90,54,0.35)] transition-all flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[19px]">
                    done
                  </span>
                  <span>
                    {creating
                      ? 'Creating Trip...'
                      : 'Create Trip & Initialize Plan'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
