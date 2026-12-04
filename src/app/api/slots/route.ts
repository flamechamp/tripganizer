import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { isValidGoogleMapsUrl, parseTimeToDate } from '@/lib/utils';
import { resolveGoogleMapsPlace } from '@/lib/gmaps';
import {
  buildTransportTitle,
  VALID_TRANSPORT_MODES,
  TransportModeType,
} from '@/lib/transport';
import { FoodSubcategory, SlotCategory, TransportMode } from '@prisma/client';

const VALID_CATEGORIES: SlotCategory[] = [
  'TRANSPORT',
  'ACCOMMODATION',
  'FOOD',
  'ACTIVITIES',
];
const VALID_FOOD_TYPES: FoodSubcategory[] = [
  'BREAKFAST',
  'LUNCH',
  'DINNER',
  'OTHERS',
];

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const planDayId = String(body.planDayId || '').trim();
    const category = String(body.category || '').toUpperCase() as SlotCategory;
    const rawFoodType = body.foodType
      ? (String(body.foodType).toUpperCase() as FoodSubcategory)
      : null;

    if (!planDayId || !VALID_CATEGORIES.includes(category)) {
      return NextResponse.json(
        { error: 'Valid planDayId and category are required.' },
        { status: 400 }
      );
    }

    if (category === 'FOOD' && (!rawFoodType || !VALID_FOOD_TYPES.includes(rawFoodType))) {
      return NextResponse.json(
        {
          error:
            'Food slots must specify a valid meal sub-category (BREAKFAST, LUNCH, DINNER, or OTHERS).',
        },
        { status: 400 }
      );
    }

    const foodType = category === 'FOOD' ? rawFoodType : null;

    // Verify ownership
    const planDay = await prisma.planDay.findFirst({
      where: {
        id: planDayId,
        plan: {
          trip: {
            userId: user.id,
          },
        },
      },
      include: {
        slots: true,
      },
    });

    if (!planDay) {
      return NextResponse.json({ error: 'Day not found.' }, { status: 404 });
    }

    const defaultTitle =
      category === 'FOOD' && foodType
        ? foodType.charAt(0) + foodType.slice(1).toLowerCase()
        : category.charAt(0) + category.slice(1).toLowerCase();

    const slotTitle = body.slotTitle
      ? String(body.slotTitle).trim()
      : defaultTitle;
    const startTime = parseTimeToDate(body.startTime);
    const endTime = parseTimeToDate(body.endTime);

    let nextOrder =
      planDay.slots.length > 0
        ? Math.max(...planDay.slots.map((s) => s.sortOrder)) + 10
        : 10;

    if (category === 'ACCOMMODATION') {
      nextOrder = 0;
    } else if (category === 'FOOD' && foodType === 'BREAKFAST') {
      const lunchOrDinner = planDay.slots.filter(
        (s) =>
          s.category === 'FOOD' &&
          (s.foodType === 'LUNCH' || s.foodType === 'DINNER')
      );
      if (lunchOrDinner.length > 0) {
        const minMealOrder = Math.min(...lunchOrDinner.map((s) => s.sortOrder));
        nextOrder = Math.max(1, minMealOrder - 1);
      }
    } else if (category === 'FOOD' && foodType === 'LUNCH') {
      const dinners = planDay.slots.filter(
        (s) => s.category === 'FOOD' && s.foodType === 'DINNER'
      );
      if (dinners.length > 0) {
        const minDinnerOrder = Math.min(...dinners.map((s) => s.sortOrder));
        nextOrder = Math.max(2, minDinnerOrder - 1);
      }
    }

    // Optional initial option
    const initialOption = body.initialOption;
    if (
      initialOption?.googleMapsUrl &&
      !isValidGoogleMapsUrl(initialOption.googleMapsUrl)
    ) {
      return NextResponse.json(
        {
          error:
            'Invalid Google Maps link. Please use a valid google.com/maps, maps.google.com, or maps.app.goo.gl URL.',
        },
        { status: 400 }
      );
    }

    let resolvedInitialTitle = initialOption?.title
      ? String(initialOption.title).trim()
      : '';
    let resolvedInitialThumb = initialOption?.thumbnailUrl
      ? String(initialOption.thumbnailUrl).trim()
      : null;
    let resolvedInitialAddr = initialOption?.placeAddress
      ? String(initialOption.placeAddress).trim()
      : null;
    let resolvedInitialMeta = initialOption?.placeMeta
      ? String(initialOption.placeMeta).trim()
      : null;

    const rawTransportMode = initialOption?.transportMode
      ? (String(initialOption.transportMode).toUpperCase() as TransportModeType)
      : null;
    const transportMode: TransportMode | null =
      category === 'TRANSPORT' &&
      rawTransportMode &&
      VALID_TRANSPORT_MODES.includes(rawTransportMode)
        ? (rawTransportMode as TransportMode)
        : null;
    const transportFrom =
      category === 'TRANSPORT' && initialOption?.transportFrom
        ? String(initialOption.transportFrom).trim()
        : null;
    const transportTo =
      category === 'TRANSPORT' && initialOption?.transportTo
        ? String(initialOption.transportTo).trim()
        : null;
    const transportNumber =
      category === 'TRANSPORT' &&
      (transportMode === 'FLIGHT' || transportMode === 'TRAIN') &&
      initialOption?.transportNumber
        ? String(initialOption.transportNumber).trim()
        : null;

    if (
      category === 'TRANSPORT' &&
      !resolvedInitialTitle &&
      (transportMode || transportFrom || transportTo || transportNumber)
    ) {
      resolvedInitialTitle = buildTransportTitle({
        transportMode,
        transportFrom,
        transportTo,
        transportNumber,
      });
    }

    if (
      initialOption?.googleMapsUrl &&
      String(initialOption.googleMapsUrl).trim() &&
      (!resolvedInitialTitle || !resolvedInitialThumb)
    ) {
      const resolved = await resolveGoogleMapsPlace(
        String(initialOption.googleMapsUrl).trim()
      );
      if (!resolvedInitialTitle) resolvedInitialTitle = resolved.title;
      if (!resolvedInitialThumb) resolvedInitialThumb = resolved.thumbnailUrl;
      if (!resolvedInitialAddr) resolvedInitialAddr = resolved.placeAddress;
      if (!resolvedInitialMeta) resolvedInitialMeta = resolved.placeMeta;
    }

    const slot = await prisma.$transaction(async (tx) => {
      const createdSlot = await tx.itinerarySlot.create({
        data: {
          planDayId,
          category,
          foodType,
          slotTitle,
          sortOrder: body.sortOrder !== undefined ? Number(body.sortOrder) : nextOrder,
          startTime,
          endTime,
        },
      });

      if (initialOption && resolvedInitialTitle) {
        await tx.slotOption.create({
          data: {
            slotId: createdSlot.id,
            title: resolvedInitialTitle,
            description: initialOption.description
              ? String(initialOption.description).trim()
              : null,
            googleMapsUrl: initialOption.googleMapsUrl
              ? String(initialOption.googleMapsUrl).trim()
              : null,
            thumbnailUrl: resolvedInitialThumb,
            placeAddress: resolvedInitialAddr,
            placeMeta: resolvedInitialMeta,
            bookingText: initialOption.bookingText
              ? String(initialOption.bookingText).trim()
              : null,
            transportMode,
            transportFrom,
            transportTo,
            transportNumber,
            status: 'CANDIDATE',
            sortOrder: 1,
          },
        });
      }

      return tx.itinerarySlot.findUnique({
        where: { id: createdSlot.id },
        include: {
          options: {
            orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
            include: { attachments: true },
          },
        },
      });
    });

    return NextResponse.json({ slot }, { status: 201 });
  } catch (error) {
    console.error('Create slot error:', error);
    return NextResponse.json(
      { error: 'Failed to create itinerary slot.' },
      { status: 500 }
    );
  }
}
