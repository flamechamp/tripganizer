'use client';

import React, { useState, useEffect } from 'react';
import {
  TRANSPORT_MODES,
  TransportModeType,
  getTransportModeConfig,
  buildTransportTitle,
} from '@/lib/transport';
import type {
  SlotCategoryType,
  FoodSubcategoryType,
  OptionItem,
  TripWorkspaceData,
  PlanItem,
  DayItem,
  SlotItem,
} from './TripWorkspaceClient';

interface ResolvedGmapsPlace {
  title: string;
  thumbnailUrl: string | null;
  placeAddress: string | null;
  placeMeta: string | null;
  resolvedUrl: string;
}

export function CreateSlotModal({
  modalData,
  onClose,
  onCreated,
}: {
  modalData: {
    planDayId: string;
    dayNumber: number;
    category: SlotCategoryType;
    foodType: FoodSubcategoryType | null;
  };
  onClose: () => void;
  onCreated: () => void;
}) {
  const [category, setCategory] = useState<SlotCategoryType>(
    modalData.category
  );
  const [foodType, setFoodType] = useState<FoodSubcategoryType>(
    modalData.foodType || 'LUNCH'
  );
  const [slotTitle, setSlotTitle] = useState(
    modalData.category === 'FOOD' && modalData.foodType
      ? modalData.foodType.charAt(0) + modalData.foodType.slice(1).toLowerCase()
      : modalData.category === 'TRANSPORT'
      ? 'Morning Transfer / Flight'
      : modalData.category === 'ACCOMMODATION'
      ? 'Hotel Check-in'
      : 'Sightseeing / Activity'
  );
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  const [optionTitle, setOptionTitle] = useState('');
  const [description, setDescription] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [bookingText, setBookingText] = useState('');

  // Transport-specific fields
  const [transportMode, setTransportMode] = useState<TransportModeType>('FLIGHT');
  const [transportFrom, setTransportFrom] = useState('');
  const [transportTo, setTransportTo] = useState('');
  const [transportNumber, setTransportNumber] = useState('');

  const [resolvedPlace, setResolvedPlace] = useState<ResolvedGmapsPlace | null>(
    null
  );
  const [resolvingGmaps, setResolvingGmaps] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isGmapsPrimary = category === 'FOOD' || category === 'ACCOMMODATION';
  const isAccommodation = category === 'ACCOMMODATION';
  const isTransport = category === 'TRANSPORT';
  const activeTransportConfig = getTransportModeConfig(transportMode);

  useEffect(() => {
    const trimmed = googleMapsUrl.trim();
    if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
      setResolvedPlace(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setResolvingGmaps(true);
      try {
        const res = await fetch(
          `/api/gmaps-resolve?url=${encodeURIComponent(trimmed)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data.place) {
          setResolvedPlace(data.place);
          if (isGmapsPrimary || !optionTitle.trim()) {
            setOptionTitle(data.place.title);
          }
        }
      } catch {
        // ignore preview errors
      } finally {
        if (!cancelled) setResolvingGmaps(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [googleMapsUrl, isGmapsPrimary]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const hasTransportData =
        isTransport &&
        Boolean(
          transportFrom.trim() ||
            transportTo.trim() ||
            (activeTransportConfig.hasNumber && transportNumber.trim()) ||
            description.trim()
        );

      const hasInitialOption = isGmapsPrimary
        ? Boolean(googleMapsUrl.trim() || optionTitle.trim())
        : isTransport
        ? hasTransportData
        : Boolean(optionTitle.trim());

      const computedTransportTitle = isTransport
        ? buildTransportTitle({
            transportMode,
            transportFrom,
            transportTo,
            transportNumber,
          })
        : '';

      const res = await fetch('/api/slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planDayId: modalData.planDayId,
          category,
          foodType: category === 'FOOD' ? foodType : null,
          slotTitle,
          startTime: startTime || null,
          endTime: endTime || null,
          initialOption: hasInitialOption
            ? {
                title: isTransport
                  ? computedTransportTitle
                  : resolvedPlace?.title || optionTitle.trim(),
                description,
                googleMapsUrl: isTransport ? null : googleMapsUrl,
                bookingText: isGmapsPrimary || isTransport ? null : bookingText,
                thumbnailUrl: isTransport
                  ? null
                  : resolvedPlace?.thumbnailUrl || null,
                placeAddress: isTransport
                  ? null
                  : resolvedPlace?.placeAddress || null,
                placeMeta: isTransport ? null : resolvedPlace?.placeMeta || null,
                transportMode: isTransport ? transportMode : null,
                transportFrom: isTransport ? transportFrom.trim() || null : null,
                transportTo: isTransport ? transportTo.trim() || null : null,
                transportNumber:
                  isTransport && activeTransportConfig.hasNumber
                    ? transportNumber.trim() || null
                    : null,
              }
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to create slot.');
        setSaving(false);
        return;
      }
      onCreated();
    } catch {
      setError('Network error.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-border-warm/60 shadow-2xl w-full max-w-lg overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-primary-container to-amber-sun flex items-center justify-center text-white shadow-xs">
              <span className="material-symbols-outlined text-[20px]">
                add_task
              </span>
            </div>
            <div>
              <h3 className="font-bold text-text-espresso text-base">
                Add Slot to Day {modalData.dayNumber}
              </h3>
              <p className="text-xs text-text-muted">
                Create a schedule slot and optionally add your first candidate
                option
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-text-muted hover:bg-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 overflow-y-auto flex-1 bg-surface-card"
        >
          {error && (
            <div className="p-3 rounded-2xl bg-error-container/70 border border-error/30 text-on-error-container text-xs flex items-start gap-2">
              <span className="material-symbols-outlined text-[16px] text-error shrink-0">
                error
              </span>
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as SlotCategoryType)
                }
                className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso focus:outline-none focus:ring-2 focus:ring-primary-container/20"
              >
                <option value="TRANSPORT">TRANSPORT</option>
                <option value="ACCOMMODATION">ACCOMMODATION</option>
                <option value="FOOD">FOOD</option>
                <option value="ACTIVITIES">ACTIVITIES</option>
              </select>
            </div>

            {category === 'FOOD' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Meal Sub-Category *
                </label>
                <select
                  value={foodType}
                  onChange={(e) => {
                    const val = e.target.value as FoodSubcategoryType;
                    setFoodType(val);
                    setSlotTitle(val.charAt(0) + val.slice(1).toLowerCase());
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso focus:outline-none focus:ring-2 focus:ring-primary-container/20"
                >
                  <option value="BREAKFAST">BREAKFAST</option>
                  <option value="LUNCH">LUNCH</option>
                  <option value="DINNER">DINNER</option>
                  <option value="OTHERS">OTHERS (Coffee / Snacks)</option>
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                Slot Label
              </label>
              <input
                type="text"
                value={slotTitle}
                onChange={(e) => setSlotTitle(e.target.value)}
                placeholder="e.g. Shibuya Lunch"
                className="w-full px-3 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-border-subtle">
            <span className="font-badge-label text-[11px] font-bold uppercase tracking-wider text-primary-container block mb-3">
              First Brainstormed Option (Optional)
            </span>

            {isGmapsPrimary ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-text-espresso mb-1">
                    Google Maps Link (Auto-populates Name &amp; Thumbnail)
                  </label>
                  <input
                    type="url"
                    value={googleMapsUrl}
                    onChange={(e) => setGoogleMapsUrl(e.target.value)}
                    placeholder="Paste Google Maps URL (e.g. https://maps.app.goo.gl/... or https://www.google.com/maps/place/...)"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>

                {resolvingGmaps && (
                  <div className="p-3 rounded-2xl bg-canvas-peach/60 border border-border-warm flex items-center gap-2 text-xs text-text-muted">
                    <span className="material-symbols-outlined text-[16px] animate-spin text-primary-container">
                      autorenew
                    </span>
                    <span>Fetching place name, photo &amp; details from Google Maps...</span>
                  </div>
                )}

                {resolvedPlace && !resolvingGmaps && (
                  <div className="p-3 rounded-2xl bg-canvas-peach/80 border border-border-warm flex items-center gap-3">
                    {resolvedPlace.thumbnailUrl ? (
                      <img
                        src={resolvedPlace.thumbnailUrl}
                        alt={resolvedPlace.title}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-xl object-cover shrink-0 border border-border-warm"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-amber-warm-bg flex items-center justify-center text-badge-food-saffron shrink-0">
                        <span className="material-symbols-outlined text-[24px]">
                          {isAccommodation ? 'hotel' : 'restaurant'}
                        </span>
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-badge-label uppercase px-2 py-0.5 rounded-full bg-badge-finalized-bg text-badge-finalized-mint border border-badge-finalized-border font-bold">
                        Auto-Populated from Google Maps
                      </span>
                      <h4 className="font-bold text-sm text-text-espresso truncate mt-1">
                        {resolvedPlace.title}
                      </h4>
                      {resolvedPlace.placeMeta && (
                        <p className="text-xs text-badge-food-saffron font-semibold truncate">
                          {resolvedPlace.placeMeta}
                        </p>
                      )}
                      {resolvedPlace.placeAddress && (
                        <p className="text-[11px] text-text-muted truncate">
                          {resolvedPlace.placeAddress}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-text-espresso mb-1">
                    Additional Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      isAccommodation
                        ? 'Optional free-text note (e.g., Check-in 3pm, near Shinjuku Station, ~¥28,000/night...)'
                        : 'Optional free-text note (e.g., Must try the yuzu ramen, cash only...)'
                    }
                    className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>
              </div>
            ) : isTransport ? (
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5">
                    Transportation Category *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {TRANSPORT_MODES.map((tm) => {
                      const selected = transportMode === tm.mode;
                      return (
                        <button
                          key={tm.mode}
                          type="button"
                          onClick={() => {
                            setTransportMode(tm.mode);
                            if (
                              !slotTitle.trim() ||
                              slotTitle === 'Morning Transfer / Flight' ||
                              TRANSPORT_MODES.some((m) => m.label === slotTitle)
                            ) {
                              setSlotTitle(tm.label);
                            }
                            if (!tm.hasNumber) {
                              setTransportNumber('');
                            }
                          }}
                          className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                            selected
                              ? 'bg-badge-transport-bg border-badge-transport-sky text-badge-transport-sky shadow-xs ring-2 ring-badge-transport-sky/20'
                              : 'bg-white border-border-subtle text-text-muted hover:border-border-warm hover:text-text-espresso'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {tm.icon}
                          </span>
                          <span>{tm.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-text-espresso mb-1">
                      From *
                    </label>
                    <input
                      type="text"
                      value={transportFrom}
                      onChange={(e) => setTransportFrom(e.target.value)}
                      placeholder={activeTransportConfig.fromPlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-text-espresso mb-1">
                      To *
                    </label>
                    <input
                      type="text"
                      value={transportTo}
                      onChange={(e) => setTransportTo(e.target.value)}
                      placeholder={activeTransportConfig.toPlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                    />
                  </div>
                </div>

                {activeTransportConfig.hasNumber && (
                  <div>
                    <label className="block text-xs font-bold text-text-espresso mb-1">
                      {activeTransportConfig.numberLabel}
                    </label>
                    <input
                      type="text"
                      value={transportNumber}
                      onChange={(e) => setTransportNumber(e.target.value)}
                      placeholder={activeTransportConfig.numberPlaceholder}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-text-espresso mb-1">
                    Note (Free Text)
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Terminal/platform info, seat numbers, booking ref, baggage, IC card notes..."
                    className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-text-espresso mb-1">
                    Option Title / Place Name
                  </label>
                  <input
                    type="text"
                    value={optionTitle}
                    onChange={(e) => setOptionTitle(e.target.value)}
                    placeholder="e.g. Narita Express N'EX / Shinjuku Granbell Hotel"
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-espresso mb-1">
                    Google Maps Link (Optional)
                  </label>
                  <input
                    type="url"
                    value={googleMapsUrl}
                    onChange={(e) => setGoogleMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-espresso mb-1">
                    Details / Notes (Hours, prices, pros/cons)
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Hours, prices, pros/cons..."
                    className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-text-espresso mb-1">
                    Booking Reference / Confirmation Note
                  </label>
                  <input
                    type="text"
                    value={bookingText}
                    onChange={(e) => setBookingText(e.target.value)}
                    placeholder="e.g. Ticket #NX-88219 • Car 4 Reserved"
                    className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-border-subtle bg-white text-text-espresso text-xs font-bold hover:bg-canvas-peach cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || resolvingGmaps}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-primary-container to-coral-hover text-white text-xs font-bold shadow-[0_4px_14px_rgba(255,90,54,0.3)] flex items-center gap-1.5 cursor-pointer"
            >
              <span>{saving ? 'Creating...' : 'Create Slot'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function OptionFormModal({
  modalData,
  onClose,
  onSaved,
}: {
  modalData: {
    mode: 'CREATE' | 'EDIT';
    slotId: string;
    slotLabel: string;
    category?: SlotCategoryType;
    asArchivedBackup?: boolean;
    option?: OptionItem;
  };
  onClose: () => void;
  onSaved: () => void;
}) {
  const isGmapsPrimary =
    modalData.category === 'FOOD' || modalData.category === 'ACCOMMODATION';
  const isAccommodation = modalData.category === 'ACCOMMODATION';
  const isTransport = modalData.category === 'TRANSPORT';

  const [title, setTitle] = useState(modalData.option?.title || '');
  const [description, setDescription] = useState(
    modalData.option?.description || ''
  );
  const [googleMapsUrl, setGoogleMapsUrl] = useState(
    modalData.option?.googleMapsUrl || ''
  );
  const [bookingText, setBookingText] = useState(
    modalData.option?.bookingText || ''
  );
  const [transportMode, setTransportMode] = useState<TransportModeType>(
    modalData.option?.transportMode || 'FLIGHT'
  );
  const [transportFrom, setTransportFrom] = useState(
    modalData.option?.transportFrom || ''
  );
  const [transportTo, setTransportTo] = useState(
    modalData.option?.transportTo || ''
  );
  const [transportNumber, setTransportNumber] = useState(
    modalData.option?.transportNumber || ''
  );
  const activeTransportConfig = getTransportModeConfig(transportMode);
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedGmapsPlace | null>(
    modalData.option?.title
      ? {
          title: modalData.option.title,
          thumbnailUrl: modalData.option.thumbnailUrl || null,
          placeAddress: modalData.option.placeAddress || null,
          placeMeta: modalData.option.placeMeta || null,
          resolvedUrl: modalData.option.googleMapsUrl || '',
        }
      : null
  );
  const [resolvingGmaps, setResolvingGmaps] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const trimmed = googleMapsUrl.trim();
    if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
      if (isGmapsPrimary && !modalData.option) {
        setResolvedPlace(null);
      }
      return;
    }
    // Avoid re-fetching on initial mount if editing an existing option with unchanged URL and existing thumbnail
    if (
      modalData.mode === 'EDIT' &&
      modalData.option?.googleMapsUrl === trimmed &&
      modalData.option?.thumbnailUrl
    ) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setResolvingGmaps(true);
      try {
        const res = await fetch(
          `/api/gmaps-resolve?url=${encodeURIComponent(trimmed)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data.place) {
          setResolvedPlace(data.place);
          if (isGmapsPrimary || !title.trim()) {
            setTitle(data.place.title);
          }
        }
      } catch {
        // ignore live preview error; backend will also resolve on submit
      } finally {
        if (!cancelled) setResolvingGmaps(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [googleMapsUrl, isGmapsPrimary]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (isGmapsPrimary && !googleMapsUrl.trim()) {
      setError(
        isAccommodation
          ? 'Please enter a Google Maps link for this accommodation option.'
          : 'Please enter a Google Maps link for this meal option.'
      );
      return;
    }

    if (isTransport && !transportFrom.trim() && !transportTo.trim()) {
      setError('Please enter at least a From or To location for this transport item.');
      return;
    }

    setSaving(true);

    try {
      let targetOptionId = modalData.option?.id;

      const payloadTitle = isGmapsPrimary
        ? resolvedPlace?.title || title
        : isTransport
        ? buildTransportTitle({
            transportMode,
            transportFrom,
            transportTo,
            transportNumber,
          })
        : title;

      if (modalData.mode === 'CREATE') {
        const res = await fetch('/api/options', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slotId: modalData.slotId,
            title: payloadTitle,
            description,
            googleMapsUrl: isTransport ? null : googleMapsUrl,
            bookingText: isGmapsPrimary || isTransport ? null : bookingText,
            thumbnailUrl: isTransport
              ? null
              : resolvedPlace?.thumbnailUrl || null,
            placeAddress: isTransport
              ? null
              : resolvedPlace?.placeAddress || null,
            placeMeta: isTransport ? null : resolvedPlace?.placeMeta || null,
            transportMode: isTransport ? transportMode : null,
            transportFrom: isTransport ? transportFrom.trim() || null : null,
            transportTo: isTransport ? transportTo.trim() || null : null,
            transportNumber:
              isTransport && activeTransportConfig.hasNumber
                ? transportNumber.trim() || null
                : null,
            asArchivedBackup: modalData.asArchivedBackup,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Failed to add option.');
          setSaving(false);
          return;
        }
        targetOptionId = data.option.id;
      } else if (modalData.option) {
        const res = await fetch(`/api/options/${modalData.option.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: payloadTitle,
            description,
            googleMapsUrl: isTransport ? null : googleMapsUrl,
            bookingText: isGmapsPrimary || isTransport ? null : bookingText,
            thumbnailUrl: isTransport
              ? null
              : resolvedPlace?.thumbnailUrl || null,
            placeAddress: isTransport
              ? null
              : resolvedPlace?.placeAddress || null,
            placeMeta: isTransport ? null : resolvedPlace?.placeMeta || null,
            transportMode: isTransport ? transportMode : null,
            transportFrom: isTransport ? transportFrom.trim() || null : null,
            transportTo: isTransport ? transportTo.trim() || null : null,
            transportNumber:
              isTransport && activeTransportConfig.hasNumber
                ? transportNumber.trim() || null
                : null,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Failed to update option.');
          setSaving(false);
          return;
        }
      }

      if (!isGmapsPrimary && file && targetOptionId) {
        const formData = new FormData();
        formData.append('optionId', targetOptionId);
        formData.append('file', file);
        const upRes = await fetch('/api/attachments', {
          method: 'POST',
          body: formData,
        });
        if (!upRes.ok) {
          const upData = await upRes.json();
          setError(upData.error || 'Option saved, but file upload failed.');
          setSaving(false);
          return;
        }
      }

      onSaved();
    } catch {
      setError('Network error.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-border-warm/60 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-text-espresso text-base">
              {modalData.mode === 'CREATE'
                ? modalData.asArchivedBackup
                  ? 'Add Backup Option to Archive'
                  : isGmapsPrimary
                  ? `Add ${modalData.slotLabel} Option via Google Maps`
                  : 'Brainstorm Candidate Option'
                : 'Edit Option'}
            </h3>
            <p className="text-xs text-text-muted">
              Slot: {modalData.slotLabel}
              {isGmapsPrimary
                ? ' • Name, photo & details populate automatically from Google Maps'
                : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-text-muted hover:bg-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-surface-card">
          {error && (
            <div className="p-3 rounded-2xl bg-error-container/70 border border-error/30 text-on-error-container text-xs">
              {error}
            </div>
          )}

          {isGmapsPrimary ? (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Google Maps Link *
                </label>
                <input
                  type="url"
                  required
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  placeholder="https://maps.app.goo.gl/... or https://www.google.com/maps/place/..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso focus:outline-none focus:ring-2 focus:ring-primary-container/30"
                />
                <p className="text-[11px] text-text-muted mt-1">
                  Paste any Google Maps link — place name, thumbnail photo, rating &amp; address are populated automatically.
                </p>
              </div>

              {resolvingGmaps && (
                <div className="p-3.5 rounded-2xl bg-canvas-peach/60 border border-border-warm flex items-center gap-2.5 text-xs text-text-muted">
                  <span className="material-symbols-outlined text-[18px] animate-spin text-primary-container">
                    autorenew
                  </span>
                  <span>Auto-populating place name, thumbnail &amp; details from Google Maps...</span>
                </div>
              )}

              {resolvedPlace && !resolvingGmaps && (
                <div className="p-3.5 rounded-2xl bg-canvas-peach/80 border border-border-warm flex items-center gap-3.5 shadow-2xs">
                  {resolvedPlace.thumbnailUrl ? (
                    <img
                      src={resolvedPlace.thumbnailUrl}
                      alt={resolvedPlace.title}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-border-warm shadow-2xs"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-amber-warm-bg flex items-center justify-center text-badge-food-saffron shrink-0 border border-border-warm">
                      <span className="material-symbols-outlined text-[28px]">
                        {isAccommodation ? 'hotel' : 'restaurant'}
                      </span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-badge-label uppercase px-2 py-0.5 rounded-full bg-badge-finalized-bg text-badge-finalized-mint border border-badge-finalized-border font-bold">
                      <span className="material-symbols-outlined text-[12px]">
                        auto_awesome
                      </span>
                      Auto-Populated Place
                    </span>
                    <h4 className="font-bold text-base text-text-espresso truncate mt-1">
                      {resolvedPlace.title}
                    </h4>
                    {resolvedPlace.placeMeta && (
                      <p className="text-xs text-badge-food-saffron font-semibold truncate mt-0.5">
                        {resolvedPlace.placeMeta}
                      </p>
                    )}
                    {resolvedPlace.placeAddress && (
                      <p className="text-[11px] text-text-muted line-clamp-2 mt-0.5">
                        {resolvedPlace.placeAddress}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Additional Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isAccommodation
                      ? 'Optional note (e.g. Check-in 3:00 PM, Booking #HTL-902, near station exit...)'
                      : 'Optional note (e.g. Try the yuzu shio ramen, cash only, reserve 1 day ahead...)'
                  }
                  className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>
            </>
          ) : isTransport ? (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5">
                  Transportation Category *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {TRANSPORT_MODES.map((tm) => {
                    const selected = transportMode === tm.mode;
                    return (
                      <button
                        key={tm.mode}
                        type="button"
                        onClick={() => {
                          setTransportMode(tm.mode);
                          if (!tm.hasNumber) {
                            setTransportNumber('');
                          }
                        }}
                        className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                          selected
                            ? 'bg-badge-transport-bg border-badge-transport-sky text-badge-transport-sky shadow-xs ring-2 ring-badge-transport-sky/20'
                            : 'bg-white border-border-subtle text-text-muted hover:border-border-warm hover:text-text-espresso'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {tm.icon}
                        </span>
                        <span>{tm.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                    From *
                  </label>
                  <input
                    type="text"
                    required
                    value={transportFrom}
                    onChange={(e) => setTransportFrom(e.target.value)}
                    placeholder={activeTransportConfig.fromPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                    To *
                  </label>
                  <input
                    type="text"
                    required
                    value={transportTo}
                    onChange={(e) => setTransportTo(e.target.value)}
                    placeholder={activeTransportConfig.toPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>
              </div>

              {activeTransportConfig.hasNumber && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                    {activeTransportConfig.numberLabel}
                  </label>
                  <input
                    type="text"
                    value={transportNumber}
                    onChange={(e) => setTransportNumber(e.target.value)}
                    placeholder={activeTransportConfig.numberPlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Note (Free Text)
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Terminal/platform info, seat numbers, booking ref, baggage, IC card notes..."
                  className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Attach Ticket / Boarding Pass (PDF / PNG / JPG / WEBP, max 10MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-text-muted file:mr-3 file:py-1.5 file:px-3.5 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-coral-subtle file:text-primary-container hover:file:bg-amber-warm-bg"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Option Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. TeamLab Planets / Shinkansen Nozomi"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Details / Plain-Text Notes
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Hours, ticket prices, pros/cons..."
                  className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Google Maps URL
                </label>
                <input
                  type="url"
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  placeholder="https://www.google.com/maps/..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Booking Confirmation / Free-Text Note
                </label>
                <textarea
                  rows={2}
                  value={bookingText}
                  onChange={(e) => setBookingText(e.target.value)}
                  placeholder="Confirmation code, reservation time, IC card note..."
                  className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Attach Booking Voucher (PDF / PNG / JPG / WEBP, max 10MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-text-muted file:mr-3 file:py-1.5 file:px-3.5 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-coral-subtle file:text-primary-container hover:file:bg-amber-warm-bg"
                />
              </div>
            </>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-border-subtle bg-white text-text-espresso text-xs font-bold hover:bg-canvas-peach cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || resolvingGmaps}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-primary-container to-coral-hover text-white text-xs font-bold shadow-[0_4px_14px_rgba(255,90,54,0.3)] cursor-pointer disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : resolvingGmaps
                ? 'Loading Maps...'
                : modalData.mode === 'CREATE'
                ? 'Add Option'
                : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TripPeriodModal({
  trip,
  onClose,
  onSaved,
}: {
  trip: TripWorkspaceData;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(trip.title);
  const [destination, setDestination] = useState(trip.destination);
  const [isOpenPeriod, setIsOpenPeriod] = useState(trip.isOpenPeriod);
  const [startDate, setStartDate] = useState(trip.startDate || '2026-12-10');
  const [endDate, setEndDate] = useState(trip.endDate || '2026-12-18');
  const [durationDays, setDurationDays] = useState(trip.durationDays);
  const [openPeriodLabel, setOpenPeriodLabel] = useState(trip.openPeriodLabel);
  const [notes, setNotes] = useState(trip.notes || '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/trips/${trip.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          destination,
          isOpenPeriod,
          startDate: isOpenPeriod ? null : startDate,
          endDate: isOpenPeriod ? null : endDate,
          durationDays,
          openPeriodLabel,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to update trip.');
        setSaving(false);
        return;
      }
      onSaved();
    } catch {
      setError('Network error.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-border-warm/60 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-text-espresso text-base">
              Edit Trip Details &amp; Period Mode
            </h3>
            <p className="text-xs text-text-muted">
              Switching from Open Period to Fixed Dates maps all existing days to
              calendar dates without data loss
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-text-muted hover:bg-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-surface-card">
          {error && (
            <div className="p-3 rounded-2xl bg-error-container/70 border border-error/30 text-on-error-container text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                Destination *
              </label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                Trip Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1.5">
              Period Mode
            </label>
            <div className="grid grid-cols-2 gap-1 p-1.5 bg-canvas-peach/80 border border-border-warm/60 rounded-full">
              <button
                type="button"
                onClick={() => setIsOpenPeriod(false)}
                className={`py-2 px-3 rounded-full text-xs transition cursor-pointer ${
                  !isOpenPeriod
                    ? 'bg-white text-text-espresso font-bold shadow-xs'
                    : 'text-text-muted font-medium'
                }`}
              >
                Fixed Calendar Dates
              </button>
              <button
                type="button"
                onClick={() => setIsOpenPeriod(true)}
                className={`py-2 px-3 rounded-full text-xs transition cursor-pointer ${
                  isOpenPeriod
                    ? 'bg-white text-text-espresso font-bold shadow-xs'
                    : 'text-text-muted font-medium'
                }`}
              >
                Open Period
              </button>
            </div>
          </div>

          {!isOpenPeriod ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (endDate < e.target.value) setEndDate(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  End Date *
                </label>
                <input
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Duration (Days) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  required
                  value={durationDays}
                  onChange={(e) =>
                    setDurationDays(
                      Math.max(1, Math.min(60, Number(e.target.value) || 1))
                    )
                  }
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                  Open Period Label
                </label>
                <input
                  type="text"
                  value={openPeriodLabel}
                  onChange={(e) => setOpenPeriodLabel(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
              Trip Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-border-subtle bg-white text-text-espresso text-xs font-bold hover:bg-canvas-peach cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-primary-container to-coral-hover text-white text-xs font-bold shadow-[0_4px_14px_rgba(255,90,54,0.3)] cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Trip Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PlanVersionModal({
  tripId,
  modalData,
  onClose,
  onSaved,
}: {
  tripId: string;
  modalData: {
    mode: 'NEW' | 'DUPLICATE' | 'RENAME';
    sourcePlanId?: string;
    initialName?: string;
  };
  onClose: () => void;
  onSaved: (newPlanId?: string) => void;
}) {
  const [name, setName] = useState(modalData.initialName || '');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (modalData.mode === 'RENAME' && modalData.sourcePlanId) {
        const res = await fetch(
          `/api/trips/${tripId}/plans/${modalData.sourcePlanId}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, description }),
          }
        );
        if (!res.ok) {
          setError('Failed to rename plan.');
          setSaving(false);
          return;
        }
        onSaved(modalData.sourcePlanId);
      } else {
        const res = await fetch(`/api/trips/${tripId}/plans`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            description,
            sourcePlanId:
              modalData.mode === 'DUPLICATE'
                ? modalData.sourcePlanId
                : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Failed to create plan version.');
          setSaving(false);
          return;
        }
        onSaved(data.plan?.id);
      }
    } catch {
      setError('Network error.');
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-border-warm/60 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
          <h3 className="font-bold text-text-espresso text-base">
            {modalData.mode === 'DUPLICATE'
              ? 'Duplicate Plan Version (Deep Clone)'
              : modalData.mode === 'RENAME'
              ? 'Rename Plan Version'
              : 'Create New Plan Version'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-text-muted hover:bg-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-surface-card">
          {error && (
            <div className="p-3 rounded-2xl bg-error-container/70 text-on-error-container text-xs">
              {error}
            </div>
          )}

          {modalData.mode === 'DUPLICATE' && (
            <div className="p-3.5 rounded-2xl bg-amber-warm-bg/70 border border-border-warm text-amber-900 text-xs leading-relaxed">
              Deep-copies all days, itinerary slots, brainstormed options,
              finalized selections, and booking attachments into a new
              independent version.
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
              Plan Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Plan B: Rainy Day Alternative"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Indoor cultural attractions & relaxed pace"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-border-subtle bg-white text-text-espresso text-xs font-bold hover:bg-canvas-peach cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-primary-container to-coral-hover text-white text-xs font-bold shadow-[0_4px_14px_rgba(255,90,54,0.3)] cursor-pointer"
            >
              {saving
                ? 'Saving...'
                : modalData.mode === 'DUPLICATE'
                ? 'Duplicate Plan'
                : modalData.mode === 'RENAME'
                ? 'Save Name'
                : 'Create Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ExportPdfModal({
  trip,
  plan,
  onClose,
}: {
  trip: TripWorkspaceData;
  plan: PlanItem;
  onClose: () => void;
}) {
  const [subtitle, setSubtitle] = useState(
    'Sunlit Wanderlust Itinerary & Daily Schedule'
  );
  const [includeCandidates, setIncludeCandidates] = useState(false);

  const exportUrl = `/api/trips/${trip.id}/plans/${
    plan.id
  }/pdf?includeCandidates=${
    includeCandidates ? 'true' : 'false'
  }&subtitle=${encodeURIComponent(subtitle)}`;

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-border-warm/60 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-text-espresso text-base">
              Export PDF Itinerary
            </h3>
            <p className="text-xs text-text-muted">
              {trip.destination} • {plan.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-text-muted hover:bg-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-6 space-y-4 bg-surface-card">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
              Studio / Planner Header Subtitle
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
            />
          </div>

          <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-canvas-peach/70 border border-border-warm cursor-pointer">
            <input
              type="checkbox"
              checked={includeCandidates}
              onChange={(e) => setIncludeCandidates(e.target.checked)}
              className="w-4 h-4 rounded text-primary-container mt-0.5"
            />
            <div className="text-xs">
              <span className="font-bold text-text-espresso block">
                Include unfinalized candidate options
              </span>
              <span className="text-text-muted block mt-0.5 leading-relaxed">
                By default, only <strong>FINALIZED</strong> options are exported.
                Archived backup options are always excluded from the PDF.
              </span>
            </div>
          </label>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-border-subtle bg-white text-text-espresso text-xs font-bold hover:bg-canvas-peach cursor-pointer"
            >
              Cancel
            </button>
            <a
              href={exportUrl}
              onClick={() => {
                setTimeout(onClose, 400);
              }}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-primary-container to-coral-hover text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_14px_rgba(255,90,54,0.3)]"
            >
              <span className="material-symbols-outlined text-[16px]">
                picture_as_pdf
              </span>
              Download PDF
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditDayModal({
  tripId,
  planId,
  day,
  onClose,
  onSaved,
}: {
  tripId: string;
  planId: string;
  day: DayItem;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(day.title || '');
  const [notes, setNotes] = useState(day.notes || '');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/trips/${tripId}/plans/${planId}/days`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dayId: day.id,
          title,
          notes,
        }),
      });
      if (res.ok) {
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-border-warm/60 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
          <h3 className="font-bold text-text-espresso text-base">
            Edit Day {day.dayNumber}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-text-muted hover:bg-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-surface-card">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
              Day Theme / Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Arrival, Shibuya Crossing & Welcome Dinner"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
              Day Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Landed at NRT Terminal 1 • Hotel Check-in at Shibuya..."
              className="w-full px-3.5 py-2 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-border-subtle bg-white text-text-espresso text-xs font-bold hover:bg-canvas-peach cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-primary-container to-coral-hover text-white text-xs font-bold shadow-[0_4px_14px_rgba(255,90,54,0.3)] cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Day'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function EditSlotModal({
  slot,
  days,
  onClose,
  onSaved,
}: {
  slot: SlotItem;
  days?: DayItem[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [slotTitle, setSlotTitle] = useState(slot.slotTitle || '');
  const [startTime, setStartTime] = useState(slot.startTime || '');
  const [endTime, setEndTime] = useState(slot.endTime || '');
  const [targetDayId, setTargetDayId] = useState(slot.planDayId);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/slots/${slot.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slotTitle,
          startTime: startTime || null,
          endTime: endTime || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to save slot changes.');
        setSaving(false);
        return;
      }

      if (targetDayId && targetDayId !== slot.planDayId) {
        const moveRes = await fetch(`/api/slots/${slot.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'moveToDay',
            targetDayId,
          }),
        });
        if (!moveRes.ok) {
          const moveData = await moveRes.json();
          setError(moveData.error || 'Failed to move slot to selected day.');
          setSaving(false);
          return;
        }
      }

      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-border-warm/60 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-canvas-cream to-canvas-peach border-b border-border-warm/60 flex items-center justify-between">
          <h3 className="font-bold text-text-espresso text-base">
            Edit Slot Details
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-text-muted hover:bg-white cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 bg-surface-card">
          {error && (
            <div className="p-3 rounded-2xl bg-error-container/70 border border-error/30 text-on-error-container text-xs">
              {error}
            </div>
          )}

          {days && days.length > 1 && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                Scheduled Day
              </label>
              <select
                value={targetDayId}
                onChange={(e) => setTargetDayId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
              >
                {days.map((d) => (
                  <option key={d.id} value={d.id}>
                    Day {d.dayNumber}
                    {d.title && d.title !== `Day ${d.dayNumber}`
                      ? ` — ${d.title}`
                      : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
              Slot Title
            </label>
            <input
              type="text"
              value={slotTitle}
              onChange={(e) => setSlotTitle(e.target.value)}
              placeholder="e.g. Shibuya Lunch Comparison"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-muted mb-1">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-border-warm/70 bg-canvas-peach/50 text-sm text-text-espresso"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-border-subtle bg-white text-text-espresso text-xs font-bold hover:bg-canvas-peach cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-gradient-to-r from-primary-container to-coral-hover text-white text-xs font-bold shadow-[0_4px_14px_rgba(255,90,54,0.3)] cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

