'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { sortDaySlots } from '@/lib/utils';
import type {
  TripWorkspaceData,
  PlanItem,
  DayItem,
  SlotItem,
  OptionItem,
  SlotCategoryType,
} from './TripWorkspaceClient';

interface MobileCompanionProps {
  trip: TripWorkspaceData;
  activePlan: PlanItem;
  selectedDay: DayItem;
  onSelectDay: (dayId: string) => void;
  onSwitchPlan: (planId: string) => void;
  onFinalizeOption: (slotId: string, optionId: string) => void;
  onOpenNewSlot: (day: DayItem, category: SlotCategoryType) => void;
  onExitMobileView: () => void;
}

const SLOT_IMAGES: Record<SlotCategoryType, string> = {
  FOOD: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCxP60WGubV1gRyzMlpuLCPjt0TH_51AEqWcEXtd5nQDz5ZC3fdF9TKFyaH2pObZhKX9wtiDbHVteJmYh77Hse5MCCOau8Ow6_vq5ZUnUNz9pdlrh-HpqjBByKM7RgI_VGsBS7Ht-D9BTTbwAmo1lMdJZAPRCBotT_FGJGGgZ54iHNTrRCDbJp5Brgg73hBHgGYCCmZdd19xdX6clecy4R015z9v5Nf4B6wrupmHmA',
  TRANSPORT:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAkrSBgPnpuz2sjfaaKTFeNan1BWO6mtSp2LIAEVp2aqmn0oUVKWUrEHfQ8xWQTCYMMJi01d8PpQroUqegVKrZYNDM3M0uAP_6rpIbobv7RXg4x9de1PpXhzwAjHHYJDwQ406ALZdhZqk-zUGuTZos0sYsO3CSCUYgVG6HlWOrOl5sr32AIgiJ8M3WKbOhu6FZ8a2AnUhK_3XkJpQNcnJqc1-WI1qiKU5pduw4Ok_8',
  ACTIVITIES:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAaRrc3lf_SGKB7LGmOlOalqZPFjKdqklr5PTxHH9P0rA4nbijPLUix1i5iEvDfnK9UkZhTYEtl9MlxzGA-tQ0gv7yJBG-I2o47yRQ9YfwjzqrNioRCOJ7FdYymk5iAHRMrPWFNk396ZwboTrsk1FPe36b_z9NxY6NNwzRVizaBldcg32eJATOOl7hxh-8zDCdmi8AgzGO0Kcw7pCd92f8rdey5ks4WbO7S7qRQGXI',
  ACCOMMODATION:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDl0GtpPsUm5clN0AksoHm9tF1C_cMYTo2Rre2lRFvYuJmj2IY1IyAAUEyqN6QNycQakJCQZ_JX0-QWtYvIHqHnyxPSYCEGXHgY2ix0FT6e2XrPFjq3l3sviV2mVQO8uiNvkJxRjCrAVp1Hn2poJuPbicU0ZxPmE82zgdcJLVh8SdMRE--aS0pdohPZcrkHvLEV30FMA25Plrvl2mdVR_0qOTO1t1iEU-p7C7D4MIU',
};

export default function MobileCompanionView({
  trip,
  activePlan,
  selectedDay,
  onSelectDay,
  onSwitchPlan,
  onFinalizeOption,
  onOpenNewSlot,
  onExitMobileView,
}: MobileCompanionProps) {
  const [activeBottomTab, setActiveBottomTab] = useState<
    'TODAY' | 'PLACES' | 'PASSES' | 'BACKUPS'
  >('TODAY');
  const [contingencySlot, setContingencySlot] = useState<SlotItem | null>(null);
  const [qrModalData, setQrModalData] = useState<{
    title: string;
    timeLabel: string;
    code: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const slots = sortDaySlots(selectedDay?.slots || []);

  // Find a hero "Next Up" slot (preferring finalized FOOD or ACTIVITIES, otherwise first finalized slot, otherwise first slot)
  const heroSlot =
    slots.find(
      (s) =>
        (s.category === 'FOOD' || s.category === 'ACTIVITIES') &&
        s.options.some((o) => o.status === 'FINALIZED')
    ) ||
    slots.find((s) => s.options.some((o) => o.status === 'FINALIZED')) ||
    slots[0];

  const heroOption: OptionItem | undefined = heroSlot
    ? heroSlot.options.find((o) => o.status === 'FINALIZED') ||
      heroSlot.options[0]
    : undefined;

  const heroBackups = heroSlot
    ? heroSlot.options.filter((o) => o.id !== heroOption?.id)
    : [];

  const totalDayBackups = slots.reduce(
    (acc, s) =>
      acc + s.options.filter((o) => o.status === 'ARCHIVED').length,
    0
  );

  function handleNextPlanSwap() {
    if (trip.plans.length <= 1) return;
    const idx = trip.plans.findIndex((p) => p.id === activePlan.id);
    const nextPlan = trip.plans[(idx + 1) % trip.plans.length];
    if (nextPlan) {
      onSwitchPlan(nextPlan.id);
    }
  }

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-text-espresso flex flex-col items-center">
      {/* Desktop framing bar when viewing Mobile Companion on large screens */}
      <div className="w-full bg-surface-card/90 border-b border-border-subtle py-2 px-4 flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-amber-warm-bg border border-border-warm text-amber-800 font-badge-label text-[10px] font-bold uppercase">
            Mobile Companion Mode
          </span>
          <span className="text-xs text-text-muted hidden sm:inline">
            Live On-The-Ground Pocket Itinerary • Instant Backup Swaps &amp; Offline QR Passes
          </span>
        </div>
        <button
          type="button"
          onClick={onExitMobileView}
          className="px-3.5 py-1 rounded-full bg-canvas-peach hover:bg-coral-subtle text-primary border border-border-warm text-xs font-bold flex items-center gap-1 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">
            desktop_windows
          </span>
          <span>Back to Full Canvas</span>
        </button>
      </div>

      {/* Mobile Phone Shell Container */}
      <div className="w-full max-w-[440px] bg-[#FFFDF9] min-h-screen shadow-[0_10px_50px_rgba(28,25,23,0.1)] border-x border-border-subtle flex flex-col relative pb-24">
        {/* Sticky Mobile Companion Header */}
        <header className="sticky top-0 w-full z-40 bg-[#FFFDF9]/95 backdrop-blur-xl border-b border-border-subtle px-4 py-3 shadow-[0_2px_12px_rgba(255,90,54,0.06)]">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <Link
                    href="/trips"
                    className="text-text-muted hover:text-primary mr-0.5"
                    title="Back to Trips"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      arrow_back
                    </span>
                  </Link>
                  <span className="text-[18px] text-text-espresso font-bold truncate max-w-[200px]">
                    {trip.title}
                  </span>
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    wb_sunny
                  </span>
                </div>
                <span className="text-xs text-text-muted flex items-center gap-1">
                  Day {String(selectedDay?.dayNumber || 1).padStart(2, '0')} of{' '}
                  {String(activePlan.days.length).padStart(2, '0')}
                  <span className="material-symbols-outlined text-[14px]">
                    expand_more
                  </span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onExitMobileView}
                  aria-label="Desktop Canvas"
                  title="Switch to Full Brainstorming Canvas"
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container-low text-text-espresso hover:bg-surface-container active:scale-95 transition-transform cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    tune
                  </span>
                </button>
                <a
                  href="tel:112"
                  aria-label="Emergency Quick Actions"
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-error-container text-on-error-container active:scale-95 transition-transform shadow-xs"
                >
                  <span className="material-symbols-outlined text-[19px]">
                    emergency
                  </span>
                </a>
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#b52603] to-primary-container p-0.5 shadow-xs shrink-0 flex items-center justify-center">
                  <div className="w-full h-full rounded-full bg-[#b52603] flex items-center justify-center text-white font-bold text-xs">
                    <span className="material-symbols-outlined text-[18px]">
                      travel_explore
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-badge-finalized-bg border border-badge-finalized-border text-badge-finalized-mint font-badge-label text-[10px] font-bold">
                <span className="material-symbols-outlined text-[13px]">
                  check_circle
                </span>
                <span>OFFLINE READY • SYNCED</span>
              </div>
              <span className="text-xs text-text-muted font-medium flex items-center gap-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-sun" />
                Today Schedule
              </span>
            </div>
          </div>
        </header>

        {/* Main Mobile Stream */}
        <main className="flex flex-col px-3.5 pt-3 space-y-4">
          {/* Live Ground Status Header & Weather Pill */}
          <div className="flex flex-col bg-surface-card rounded-2xl p-4 shadow-xs border border-border-warm/60 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex flex-col min-w-0">
                <span className="text-[17px] text-text-espresso font-bold truncate">
                  {trip.destination}
                </span>
                <span className="text-xs text-text-muted flex items-center gap-1.5 mt-0.5">
                  <span>
                    Day {selectedDay?.dayNumber || 1} of {activePlan.days.length}
                  </span>
                  <span className="inline-block w-1 h-1 rounded-full bg-amber-sun" />
                  <span className="truncate">
                    {selectedDay?.title || `Day ${selectedDay?.dayNumber || 1}`}
                  </span>
                </span>
              </div>

              <div className="flex flex-col items-end shrink-0">
                <span className="font-mono-time text-[13px] text-text-espresso font-bold tracking-tight">
                  11:42 LOCAL
                </span>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-warm-bg border border-border-warm text-[#92400E] shadow-2xs mt-1">
                  <span className="text-sm">☀️</span>
                  <span className="text-xs font-bold">Sunlit Clear</span>
                </div>
              </div>
            </div>

            {/* Active Plan & Pace Mode Indicator Switcher */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-canvas-peach border border-border-warm/50">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-3 h-3 rounded-full bg-badge-finalized-mint shadow-[0_0_8px_rgba(5,150,105,0.4)] animate-pulse shrink-0" />
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-text-espresso truncate">
                    {activePlan.name}
                  </span>
                  <span className="text-[11px] text-text-muted leading-tight truncate">
                    {activePlan.description ||
                      `${slots.length} scheduled slots • ${totalDayBackups} backups ready`}
                  </span>
                </div>
              </div>
              {trip.plans.length > 1 && (
                <button
                  type="button"
                  onClick={handleNextPlanSwap}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-surface-card border border-border-warm hover:bg-amber-warm-bg text-primary-container text-xs font-bold active:scale-95 transition-all shadow-2xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <span>Swap Plan</span>
                  <span className="material-symbols-outlined text-[16px]">
                    swap_horiz
                  </span>
                </button>
              )}
            </div>

            {/* Horizontal Day Navigation Strip */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1">
              {activePlan.days.map((d) => {
                const isSelected = d.id === selectedDay?.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onSelectDay(d.id)}
                    className={`shrink-0 min-h-[40px] px-4 py-1.5 rounded-full text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-r from-primary-container to-[#b52603] text-white font-bold shadow-[0_2px_8px_rgba(255,90,54,0.25)]'
                        : 'bg-surface-card border border-border-subtle text-text-espresso hover:border-border-warm font-semibold'
                    }`}
                  >
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-amber-sun" />
                    )}
                    <span>
                      Day {d.dayNumber}
                      {d.title && d.title !== `Day ${d.dayNumber}`
                        ? ` • ${d.title.split(' ')[0]}`
                        : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hero: "HAPPENING NEXT" Card */}
          {heroSlot && heroOption && (
            <div className="relative bg-surface-card rounded-2xl overflow-hidden shadow-md border border-border-warm/70">
              <div className="h-32 relative w-full overflow-hidden">
                <img
                  src={
                    heroOption.thumbnailUrl ||
                    SLOT_IMAGES[heroSlot.category] ||
                    SLOT_IMAGES.FOOD
                  }
                  alt={heroOption.title}
                  referrerPolicy="no-referrer"
                  className="object-cover object-center w-full h-full transform hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-card via-surface-card/40 to-black/20" />
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  <span className="px-3 py-1 rounded-full bg-gradient-to-r from-primary-container to-[#b52603] text-white font-badge-label text-[11px] tracking-wider uppercase font-bold shadow-md flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">
                      alarm
                    </span>
                    NEXT UP • {heroSlot.startTime || 'TODAY'}
                  </span>
                </div>
                <div className="absolute top-3 right-3 flex items-center gap-1 px-3 py-1 rounded-full bg-badge-finalized-bg border border-badge-finalized-border text-badge-finalized-mint font-badge-label text-[11px] font-bold shadow-xs backdrop-blur-md">
                  <span className="material-symbols-outlined text-[14px]">
                    check_circle
                  </span>
                  <span>{heroOption.status}</span>
                </div>
              </div>

              <div className="p-4 pt-1 flex flex-col space-y-3">
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-badge-food-bg border border-badge-food-border text-badge-food-saffron font-badge-label text-[11px] font-bold">
                      {heroSlot.category}
                      {heroSlot.foodType ? ` • ${heroSlot.foodType}` : ''}
                    </span>
                    <span className="text-xs text-text-muted flex items-center gap-0.5 font-medium">
                      <span className="material-symbols-outlined text-[15px] text-amber-sun">
                        directions_walk
                      </span>
                      Ready on schedule
                    </span>
                  </div>
                  <h2 className="text-[20px] leading-[28px] text-text-espresso font-bold mt-1.5">
                    {heroOption.title}
                  </h2>
                  {heroOption.description && (
                    <span className="text-[13px] text-text-muted flex items-center gap-1 mt-0.5 line-clamp-2">
                      <span className="material-symbols-outlined text-[16px] text-primary shrink-0">
                        pin_drop
                      </span>
                      {heroOption.description}
                    </span>
                  )}
                </div>

                {heroOption.bookingText && (
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-canvas-peach border border-border-warm/60 text-[13px] text-text-espresso">
                    <span className="material-symbols-outlined text-[18px] text-badge-food-saffron shrink-0">
                      tips_and_updates
                    </span>
                    <span className="truncate">{heroOption.bookingText}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={
                      heroOption.googleMapsUrl ||
                      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${heroOption.title} ${trip.destination}`
                      )}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[42px] px-3.5 py-2 rounded-full bg-gradient-to-r from-primary-container to-[#b52603] text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform shadow-[0_2px_8px_rgba(255,90,54,0.25)]"
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      near_me
                    </span>
                    <span>Google Maps</span>
                    <span className="material-symbols-outlined text-[13px]">
                      open_in_new
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setContingencySlot(heroSlot)}
                    className="min-h-[42px] px-3.5 py-2 rounded-full bg-teal-marine-bg border border-teal-marine-border text-secondary text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform hover:bg-cyan-100 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px] text-teal-marine">
                      inventory_2
                    </span>
                    <span>{heroBackups.length} Backups Ready</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Section Header */}
          <div className="flex items-center justify-between pt-1 px-1">
            <div className="flex items-center gap-2">
              <span className="text-[18px] text-text-espresso font-bold">
                Today&apos;s Timeline
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-canvas-peach border border-border-warm text-primary-container font-badge-label text-[11px] font-bold">
                {slots.length} SLOTS
              </span>
            </div>
            <span className="text-xs text-badge-finalized-mint font-bold flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-badge-finalized-mint animate-pulse" />
              All Systems Green
            </span>
          </div>

          {/* Chronological Timeline Stream */}
          <div className="relative flex flex-col space-y-4 pl-5">
            <div className="absolute left-2 top-4 bottom-4 w-1 rounded-full bg-gradient-to-b from-badge-transport-border via-badge-food-border to-amber-warm-bg -translate-x-1/2" />

            {slots.length === 0 ? (
              <div className="bg-surface-card rounded-2xl p-6 text-center border border-dashed border-border-warm">
                <p className="text-sm font-bold text-text-espresso">
                  No slots scheduled for Day {selectedDay?.dayNumber} yet
                </p>
                <p className="text-xs text-text-muted mt-1 mb-3">
                  Add a slot below or switch to Full Canvas to brainstorm.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenNewSlot(selectedDay, 'ACTIVITIES')}
                  className="px-4 py-2 rounded-full bg-primary-container text-white text-xs font-bold cursor-pointer"
                >
                  + Add Slot
                </button>
              </div>
            ) : (
              slots.map((slot) => {
                const finalizedOpt = slot.options.find(
                  (o) => o.status === 'FINALIZED'
                );
                const backups = slot.options.filter(
                  (o) => o.status === 'ARCHIVED'
                );
                const candidates = slot.options.filter(
                  (o) => o.status === 'CANDIDATE'
                );

                const dotColor =
                  slot.category === 'TRANSPORT'
                    ? 'bg-badge-transport-sky'
                    : slot.category === 'FOOD'
                    ? 'bg-primary-container'
                    : slot.category === 'ACCOMMODATION'
                    ? 'bg-badge-activity-violet'
                    : 'bg-amber-sun';

                return (
                  <div key={slot.id} className="relative flex flex-col">
                    {/* Node Anchor */}
                    <div
                      className={`absolute -left-5 top-4 w-4 h-4 rounded-full ${dotColor} ring-4 ring-[#FFFDF9] -translate-x-1/2 flex items-center justify-center shadow-2xs`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    </div>

                    {finalizedOpt ? (
                      /* FINALIZED MOBILE CARD */
                      <div className="bg-surface-card rounded-2xl p-4 shadow-xs border-2 border-border-warm/80 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-badge-label text-[11px] font-bold flex items-center gap-1 border ${
                                slot.category === 'TRANSPORT'
                                  ? 'bg-badge-transport-bg border-badge-transport-border text-badge-transport-sky'
                                  : slot.category === 'FOOD'
                                  ? 'bg-badge-food-bg border-badge-food-border text-badge-food-saffron'
                                  : 'bg-amber-warm-bg border-border-warm text-[#B45309]'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[13px]">
                                {slot.category === 'TRANSPORT'
                                  ? 'train'
                                  : slot.category === 'FOOD'
                                  ? 'ramen_dining'
                                  : slot.category === 'ACCOMMODATION'
                                  ? 'hotel'
                                  : 'wb_twilight'}
                              </span>
                              {slot.category}
                              {slot.foodType ? ` • ${slot.foodType}` : ''}
                            </span>
                            {(slot.startTime || slot.endTime) && (
                              <span className="font-mono-time text-xs text-text-espresso font-bold">
                                {slot.startTime}
                                {slot.endTime ? ` - ${slot.endTime}` : ''}
                              </span>
                            )}
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-badge-finalized-bg border border-badge-finalized-border text-badge-finalized-mint font-badge-label text-[10px] font-bold flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px]">
                              check_circle
                            </span>
                            <span>ACTIVE SLOT</span>
                          </span>
                        </div>

                        <div className="flex items-start gap-3">
                          {finalizedOpt.thumbnailUrl && (
                            <img
                              src={finalizedOpt.thumbnailUrl}
                              alt={finalizedOpt.title}
                              referrerPolicy="no-referrer"
                              className="w-16 h-16 rounded-xl object-cover shrink-0 border border-border-warm/60"
                            />
                          )}
                          <div className="flex flex-col min-w-0">
                            <h3 className="text-[16px] text-text-espresso font-bold">
                              {finalizedOpt.title}
                            </h3>
                            {finalizedOpt.placeMeta && (
                              <span className="text-xs font-semibold text-badge-food-saffron">
                                {finalizedOpt.placeMeta}
                              </span>
                            )}
                            {finalizedOpt.description && (
                              <span className="text-[13px] text-text-muted mt-0.5">
                                {finalizedOpt.description}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Booking / Ticket Box */}
                        {finalizedOpt.bookingText && (
                          <div className="flex items-center justify-between p-3 rounded-xl bg-badge-transport-bg/60 border border-badge-transport-border/60 gap-2">
                            <div className="flex flex-col min-w-0">
                              <span className="text-[10px] text-badge-transport-sky uppercase font-bold tracking-wider">
                                Booking / Reference
                              </span>
                              <span className="font-mono-time text-xs text-text-espresso font-bold truncate">
                                {finalizedOpt.bookingText}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(
                                  finalizedOpt.bookingText || ''
                                );
                                setCopiedId(finalizedOpt.id);
                                setTimeout(() => setCopiedId(null), 1800);
                              }}
                              className="min-h-[34px] px-3 py-1 rounded-full bg-surface-card border border-badge-transport-border text-badge-transport-sky font-badge-label text-[10px] font-bold active:scale-95 transition-transform flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[13px]">
                                content_copy
                              </span>
                              <span>
                                {copiedId === finalizedOpt.id
                                  ? 'COPIED!'
                                  : 'COPY'}
                              </span>
                            </button>
                          </div>
                        )}

                        {/* Offline QR Pass Box for Activities/Transport/Vouchers */}
                        {(slot.category === 'ACTIVITIES' ||
                          finalizedOpt.attachments.length > 0) && (
                          <div className="flex items-center justify-between p-3 rounded-xl bg-canvas-peach border border-border-warm/70">
                            <div className="flex items-center gap-2.5">
                              <div className="w-10 h-10 bg-text-espresso rounded-lg p-1.5 shrink-0 flex items-center justify-center shadow-2xs">
                                <span className="material-symbols-outlined text-white text-[22px]">
                                  qr_code_2
                                </span>
                              </div>
                              <div className="flex flex-col">
                                <div className="flex items-center gap-1 text-badge-finalized-mint font-badge-label text-[10px] font-bold">
                                  <span className="material-symbols-outlined text-[12px]">
                                    offline_pin
                                  </span>
                                  <span>SAVED OFFLINE</span>
                                </div>
                                <span className="text-xs font-bold text-text-espresso">
                                  {finalizedOpt.attachments[0]?.fileName ||
                                    'Entry Pass & Voucher'}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setQrModalData({
                                  title: finalizedOpt.title,
                                  timeLabel:
                                    slot.startTime && slot.endTime
                                      ? `${slot.startTime} - ${slot.endTime}`
                                      : slot.slotTitle || slot.category,
                                  code:
                                    finalizedOpt.bookingText ||
                                    `#PASS-${finalizedOpt.id.slice(0, 6).toUpperCase()}`,
                                })
                              }
                              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-gradient-to-r from-primary-container to-[#b52603] text-white text-xs font-bold active:scale-95 transition-transform flex items-center gap-1 shadow-xs cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                qr_code_scanner
                              </span>
                              <span>View QR</span>
                            </button>
                          </div>
                        )}

                        {/* Contingency Backup Swap Trigger */}
                        {backups.length > 0 && (
                          <div className="flex flex-col p-3 rounded-xl bg-canvas-peach border border-border-warm/70 space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="material-symbols-outlined text-[17px] text-badge-food-saffron">
                                  alt_route
                                </span>
                                <span className="text-xs font-bold text-text-espresso">
                                  Backup Options Available ({backups.length})
                                </span>
                              </div>
                              <span className="font-badge-label text-[10px] text-primary-container font-bold px-2 py-0.5 rounded-full bg-amber-warm-bg border border-border-warm">
                                INSTANT SWAP
                              </span>
                            </div>
                            <p className="text-[12px] text-text-muted">
                              Alternatives:{' '}
                              {backups.map((b) => b.title).join(' • ')}
                            </p>
                            <button
                              type="button"
                              onClick={() => setContingencySlot(slot)}
                              className="min-h-[38px] w-full px-3 py-1.5 rounded-full bg-surface-card border border-border-warm text-text-espresso text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform hover:bg-amber-warm-bg shadow-2xs cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[16px] text-badge-food-saffron">
                                sync_alt
                              </span>
                              <span>Swap with Saved Backup</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* BRAINSTORMING / DECISION PENDING MOBILE CARD */
                      <div className="bg-surface-card rounded-2xl p-4 shadow-xs border border-border-subtle hover:border-badge-food-border transition-colors space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-badge-food-bg border border-badge-food-border text-badge-food-saffron font-badge-label text-[11px] font-bold flex items-center gap-1">
                              <span className="material-symbols-outlined text-[13px]">
                                restaurant
                              </span>
                              {slot.category}
                              {slot.foodType ? ` • ${slot.foodType}` : ''}
                            </span>
                            {slot.startTime && (
                              <span className="font-mono-time text-xs text-text-muted">
                                {slot.startTime}
                              </span>
                            )}
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-badge-activity-bg border border-badge-activity-border text-badge-activity-violet font-badge-label text-[10px] font-bold flex items-center gap-1">
                            <span className="material-symbols-outlined text-[13px]">
                              how_to_vote
                            </span>
                            <span>DECISION PENDING</span>
                          </span>
                        </div>

                        <div className="flex flex-col">
                          <h3 className="text-[16px] text-text-espresso font-bold">
                            {slot.slotTitle || `${slot.category} Candidates`}
                          </h3>
                          <span className="text-xs text-text-muted">
                            Tap Finalize to lock your choice and archive the rest.
                          </span>
                        </div>

                        <div className="space-y-2">
                          {candidates.map((cand, cIdx) => (
                            <div
                              key={cand.id}
                              className="p-3 rounded-xl bg-canvas-peach border border-border-warm/70 flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {cand.thumbnailUrl && (
                                  <img
                                    src={cand.thumbnailUrl}
                                    alt={cand.title}
                                    referrerPolicy="no-referrer"
                                    className="w-11 h-11 rounded-lg object-cover shrink-0 border border-border-warm/60"
                                  />
                                )}
                                <div className="flex flex-col min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-text-espresso truncate">
                                      Option {String.fromCharCode(65 + cIdx)}:{' '}
                                      {cand.title}
                                    </span>
                                  </div>
                                  {cand.placeMeta && (
                                    <span className="text-[11px] font-semibold text-badge-food-saffron truncate">
                                      {cand.placeMeta}
                                    </span>
                                  )}
                                  {cand.description && (
                                    <span className="text-[11px] text-text-muted truncate">
                                      {cand.description}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  onFinalizeOption(slot.id, cand.id)
                                }
                                className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-gradient-to-r from-primary-container to-[#b52603] text-white font-badge-label text-[10px] font-bold active:scale-95 transition-transform shrink-0 shadow-2xs cursor-pointer"
                              >
                                FINALIZE
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Ground Utilities / Safety Card */}
          <div className="bg-surface-card rounded-2xl p-4 shadow-xs border border-border-warm/60 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-badge-finalized-mint">
                  offline_bolt
                </span>
                <span className="text-xs font-bold text-text-espresso">
                  {trip.destination} Offline Travel Kit
                </span>
              </div>
              <span className="font-badge-label text-[10px] text-text-muted font-bold">
                SYNCED READY
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${trip.destination} transit map`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="p-3 rounded-xl bg-badge-transport-bg/70 border border-badge-transport-border/70 flex items-center gap-2.5"
              >
                <span className="material-symbols-outlined text-[22px] text-badge-transport-sky shrink-0">
                  subway
                </span>
                <div className="flex flex-col truncate">
                  <span className="text-xs font-bold text-text-espresso">
                    Transit Map
                  </span>
                  <span className="text-[11px] text-text-muted truncate">
                    Directions &amp; Rail
                  </span>
                </div>
              </a>
              <div className="p-3 rounded-xl bg-error-container/60 border border-error-container flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[22px] text-error shrink-0">
                  sos
                </span>
                <div className="flex flex-col truncate">
                  <span className="text-xs font-bold text-text-espresso">
                    Local Emergency
                  </span>
                  <span className="text-[11px] text-text-muted truncate">
                    110 / 119 / 112
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>

        {/* Fixed Mobile Bottom Navigation */}
        <nav className="fixed bottom-0 w-full max-w-[440px] z-40 bg-[#FFFDF9]/95 backdrop-blur-xl border-t border-border-subtle shadow-[0_-2px_12px_rgba(255,90,54,0.06)]">
          <div className="flex items-center justify-around h-16 px-3">
            <button
              type="button"
              onClick={() => setActiveBottomTab('TODAY')}
              className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] transition-all relative cursor-pointer ${
                activeBottomTab === 'TODAY'
                  ? 'text-[#b52603] font-bold'
                  : 'text-text-muted hover:text-text-espresso'
              }`}
            >
              <span className="material-symbols-outlined text-[23px]">
                sunny
              </span>
              <span className="text-[11px] tracking-tight">Today</span>
              {activeBottomTab === 'TODAY' && (
                <span className="absolute -bottom-1 w-6 h-1 rounded-full bg-primary-container" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveBottomTab('PLACES');
                window.open(
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    trip.destination
                  )}`,
                  '_blank'
                );
              }}
              className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] text-text-muted hover:text-text-espresso transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px]">
                explore
              </span>
              <span className="text-[11px] tracking-tight">Places</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveBottomTab('PASSES');
                if (heroOption) {
                  setQrModalData({
                    title: heroOption.title,
                    timeLabel: heroSlot?.startTime || 'Scheduled Entry',
                    code:
                      heroOption.bookingText ||
                      `#PASS-${heroOption.id.slice(0, 6).toUpperCase()}`,
                  });
                }
              }}
              className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] text-text-muted hover:text-text-espresso transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px]">
                confirmation_number
              </span>
              <span className="text-[11px] tracking-tight">Passes</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveBottomTab('BACKUPS');
                if (heroSlot) setContingencySlot(heroSlot);
              }}
              className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] text-text-muted hover:text-text-espresso transition-colors relative cursor-pointer"
            >
              <span className="relative">
                <span className="material-symbols-outlined text-[22px]">
                  inventory_2
                </span>
                {totalDayBackups > 0 && (
                  <span className="absolute -top-1 -right-2 px-1.5 py-0.2 rounded-full bg-primary-container text-white font-badge-label text-[10px] leading-3 shadow-2xs">
                    {totalDayBackups}
                  </span>
                )}
              </span>
              <span className="text-[11px] tracking-tight">Backups</span>
            </button>
          </div>
        </nav>

        {/* MODAL / BOTTOM SHEET: Contingency & Backup Options */}
        {contingencySlot && (
          <div className="fixed inset-0 z-50 bg-text-espresso/50 backdrop-blur-xs flex flex-col justify-end items-center p-3">
            <div className="bg-surface-card rounded-3xl p-5 shadow-2xl border border-border-warm space-y-4 w-full max-w-[420px] max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-badge-label text-[11px] text-badge-food-saffron font-bold">
                    CONTINGENCY RUNBOOK
                  </span>
                  <h3 className="text-[20px] text-text-espresso font-bold">
                    {contingencySlot.slotTitle || contingencySlot.category}{' '}
                    Backups
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setContingencySlot(null)}
                  className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-text-espresso cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    close
                  </span>
                </button>
              </div>

              <p className="text-[13px] text-text-muted">
                Switch instantly to one of your pre-vetted alternatives if
                schedules or queues change on the ground.
              </p>

              {contingencySlot.options.filter((o) => o.status !== 'FINALIZED')
                .length === 0 ? (
                <div className="p-4 rounded-2xl bg-canvas-peach border border-border-warm text-center text-xs text-text-muted">
                  No archived backup options in this slot yet. Add backup
                  options in the Full Canvas!
                </div>
              ) : (
                contingencySlot.options
                  .filter((o) => o.status !== 'FINALIZED')
                  .map((backup) => (
                    <div
                      key={backup.id}
                      className="p-3.5 rounded-2xl bg-canvas-peach border border-border-warm space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col">
                          <span className="text-[16px] text-text-espresso font-bold">
                            {backup.title}
                          </span>
                          {backup.description && (
                            <span className="text-[12px] text-text-muted">
                              {backup.description}
                            </span>
                          )}
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-warm-bg border border-border-warm text-[#92400E] font-badge-label text-[10px] font-bold shrink-0">
                          READY
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-text-muted flex items-center gap-1 font-medium">
                          <span className="material-symbols-outlined text-[15px] text-badge-food-saffron">
                            swap_horiz
                          </span>
                          Archives current active choice
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onFinalizeOption(contingencySlot.id, backup.id);
                            setContingencySlot(null);
                          }}
                          className="min-h-[38px] px-4 py-1.5 rounded-full bg-gradient-to-r from-primary-container to-[#b52603] text-white text-xs font-bold active:scale-95 transition-transform shadow-2xs cursor-pointer"
                        >
                          Make Active Plan
                        </button>
                      </div>
                    </div>
                  ))
              )}

              <button
                type="button"
                onClick={() => setContingencySlot(null)}
                className="w-full min-h-[42px] rounded-full bg-surface-container border border-border-subtle text-text-espresso text-xs font-bold hover:bg-surface-container-high transition-colors cursor-pointer"
              >
                Keep Current Selection as Active
              </button>
            </div>
          </div>
        )}

        {/* MODAL: Fullscreen Pass QR Viewer */}
        {qrModalData && (
          <div className="fixed inset-0 z-50 bg-text-espresso/70 backdrop-blur-md flex flex-col items-center justify-center p-4">
            <div className="bg-surface-card rounded-3xl p-5 shadow-2xl w-full max-w-sm flex flex-col items-center text-center space-y-4 border border-border-warm">
              <div className="flex items-center justify-between w-full">
                <span className="font-badge-label text-[11px] text-amber-sun font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">
                    confirmation_number
                  </span>
                  PASS TICKET
                </span>
                <button
                  type="button"
                  onClick={() => setQrModalData(null)}
                  className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-text-espresso cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    close
                  </span>
                </button>
              </div>
              <div className="flex flex-col items-center">
                <h4 className="text-[18px] text-text-espresso font-bold">
                  {qrModalData.title}
                </h4>
                <span className="text-xs text-text-muted">
                  Slot: {qrModalData.timeLabel}
                </span>
              </div>
              <div className="p-4 bg-text-espresso rounded-2xl flex items-center justify-center shadow-lg border-4 border-amber-warm-bg">
                <svg
                  className="w-44 h-44 text-[#FFFDF9]"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm10-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm14 0h4v4h-4v-4zm-4 4h4v4h-4v-4zm0-4h2v2h-2v-2zm4-2h2v2h-2v-2zm-2-2h2v2h-2v-2zm-2 2h2v2h-2v-2z" />
                </svg>
              </div>
              <div className="flex flex-col text-center space-y-1">
                <span className="font-mono-time text-sm font-bold text-text-espresso tracking-wider">
                  {qrModalData.code}
                </span>
                <span className="text-[12px] text-text-muted">
                  Ready for gate inspection • Offline cached
                </span>
              </div>
              <button
                type="button"
                onClick={() => setQrModalData(null)}
                className="w-full min-h-[44px] rounded-full bg-gradient-to-r from-primary-container to-[#b52603] text-white text-xs font-bold active:scale-95 transition-transform shadow-md cursor-pointer"
              >
                Done Scanning
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

