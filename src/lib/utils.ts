import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { addDays, format, parseISO } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Section 6.3: Day Date Calculation Helper
 * Computes each day's display label dynamically from the parent trip.
 */
export function formatDayLabel(
  dayNumber: number,
  trip: {
    isOpenPeriod: boolean;
    startDate?: Date | string | null;
  }
): string {
  if (trip.isOpenPeriod || !trip.startDate) {
    return `Day ${dayNumber}`;
  }
  const baseDate =
    typeof trip.startDate === 'string'
      ? parseISO(trip.startDate.split('T')[0])
      : new Date(
          trip.startDate.getUTCFullYear(),
          trip.startDate.getUTCMonth(),
          trip.startDate.getUTCDate()
        );
  const targetDate = addDays(baseDate, dayNumber - 1);
  return `Day ${dayNumber} • ${format(targetDate, 'EEE, MMM d, yyyy')}`;
}

export function formatShortDayDate(
  dayNumber: number,
  trip: {
    isOpenPeriod: boolean;
    startDate?: Date | string | null;
  }
): string | null {
  if (trip.isOpenPeriod || !trip.startDate) {
    return null;
  }
  const baseDate =
    typeof trip.startDate === 'string'
      ? parseISO(trip.startDate.split('T')[0])
      : new Date(
          trip.startDate.getUTCFullYear(),
          trip.startDate.getUTCMonth(),
          trip.startDate.getUTCDate()
        );
  const targetDate = addDays(baseDate, dayNumber - 1);
  return format(targetDate, 'EEE, MMM d');
}

export function formatDateRange(
  startDate?: Date | string | null,
  endDate?: Date | string | null
): string {
  if (!startDate || !endDate) return '';
  const start =
    typeof startDate === 'string'
      ? parseISO(startDate.split('T')[0])
      : new Date(
          startDate.getUTCFullYear(),
          startDate.getUTCMonth(),
          startDate.getUTCDate()
        );
  const end =
    typeof endDate === 'string'
      ? parseISO(endDate.split('T')[0])
      : new Date(
          endDate.getUTCFullYear(),
          endDate.getUTCMonth(),
          endDate.getUTCDate()
        );
  return `${format(start, 'MMM d, yyyy')} – ${format(end, 'MMM d, yyyy')}`;
}

/**
 * Validates standard Google Maps link formats:
 * - google.com/maps...
 * - maps.google.com...
 * - maps.app.goo.gl/...
 * - goo.gl/maps/...
 */
export function isValidGoogleMapsUrl(url: string | null | undefined): boolean {
  if (!url || !url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if (host === 'maps.app.goo.gl') return true;
    if ((host === 'goo.gl' || host === 'www.goo.gl') && path.startsWith('/maps')) {
      return true;
    }
    if (
      host === 'maps.google.com' ||
      host.startsWith('maps.google.') ||
      ((host === 'google.com' ||
        host === 'www.google.com' ||
        host.startsWith('www.google.') ||
        host.startsWith('google.')) &&
        path.startsWith('/maps'))
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function parseTimeToDate(timeStr?: string | null): Date | null {
  if (!timeStr || !timeStr.trim()) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = match[1].padStart(2, '0');
  const mins = match[2];
  return new Date(`1970-01-01T${hours}:${mins}:00.000Z`);
}

export function formatTimeFromDate(dateVal?: Date | string | null): string {
  if (!dateVal) return '';
  if (typeof dateVal === 'string') {
    if (/^\d{2}:\d{2}/.test(dateVal)) {
      return dateVal.slice(0, 5);
    }
    const d = new Date(dateVal);
    if (!isNaN(d.getTime())) {
      const h = String(d.getUTCHours()).padStart(2, '0');
      const m = String(d.getUTCMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }
    return '';
  }
  const h = String(dateVal.getUTCHours()).padStart(2, '0');
  const m = String(dateVal.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Returns chronological rank for main meals (BREAKFAST = 1, LUNCH = 2, DINNER = 3),
 * or null for non-constrained items (OTHERS / Cafe / Snacks, ACTIVITIES, TRANSPORT, ACCOMMODATION).
 */
export function getCoreMealRank(slot: {
  category: string;
  foodType?: string | null;
}): number | null {
  if (slot.category !== 'FOOD') return null;
  if (slot.foodType === 'BREAKFAST') return 1;
  if (slot.foodType === 'LUNCH') return 2;
  if (slot.foodType === 'DINNER') return 3;
  return null;
}

export function getCoreMealLabel(foodType?: string | null): string {
  if (foodType === 'BREAKFAST') return 'Breakfast';
  if (foodType === 'LUNCH') return 'Lunch';
  if (foodType === 'DINNER') return 'Dinner';
  return 'Meal';
}

/**
 * Sorts a day's slots so that ACCOMMODATION is always pinned at the top,
 * followed by all other slots in their sortOrder.
 */
export function sortDaySlots<
  T extends { category: string; sortOrder: number }
>(slots: T[]): T[] {
  return [...slots].sort((a, b) => {
    const aIsStay = a.category === 'ACCOMMODATION' ? 0 : 1;
    const bIsStay = b.category === 'ACCOMMODATION' ? 0 : 1;
    if (aIsStay !== bIsStay) return aIsStay - bIsStay;
    return a.sortOrder - b.sortOrder;
  });
}

/**
 * Validates that a proposed chronological slot order for a day satisfies:
 * 1. ACCOMMODATION slots are always persistent at the top of the itinerary.
 * 2. Core meals (BREAKFAST, LUNCH, DINNER) remain in chronological order:
 *    - BREAKFAST cannot come after LUNCH or DINNER
 *    - LUNCH cannot come before BREAKFAST or after DINNER
 *    - DINNER cannot come before BREAKFAST or LUNCH
 *    - Other items (FOOD•OTHERS / Cafe, ACTIVITIES, TRANSPORT) can go anywhere in between!
 */
export function validateDaySlotOrder(
  orderedSlots: Array<{
    id: string;
    category: string;
    foodType?: string | null;
    slotTitle?: string | null;
  }>,
  movedSlotId?: string
): { valid: boolean; error?: string } {
  let seenNonStay = false;
  for (const s of orderedSlots) {
    if (s.category === 'ACCOMMODATION') {
      if (seenNonStay) {
        return {
          valid: false,
          error:
            'Accommodation is pinned at the top of the itinerary for easy access and cannot be moved below other items.',
        };
      }
    } else {
      seenNonStay = true;
    }
  }

  const coreMeals = orderedSlots
    .map((s, idx) => ({
      slot: s,
      idx,
      rank: getCoreMealRank(s),
      label: getCoreMealLabel(s.foodType),
    }))
    .filter((item): item is typeof item & { rank: number } => item.rank !== null);

  for (let i = 0; i < coreMeals.length; i++) {
    for (let j = i + 1; j < coreMeals.length; j++) {
      const earlier = coreMeals[i];
      const later = coreMeals[j];
      if (earlier.rank > later.rank) {
        if (movedSlotId === earlier.slot.id) {
          return {
            valid: false,
            error: `${earlier.label} cannot be placed before ${later.label}. Breakfast, Lunch, and Dinner must stay in chronological order (cafes, snacks, transport, and activities can be placed anywhere in between).`,
          };
        }
        return {
          valid: false,
          error: `${later.label} cannot be placed after ${earlier.label}. Breakfast, Lunch, and Dinner must stay in chronological order (cafes, snacks, transport, and activities can be placed anywhere in between).`,
        };
      }
    }
  }

  return { valid: true };
}
