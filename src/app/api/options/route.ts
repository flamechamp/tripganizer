import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { isValidGoogleMapsUrl } from '@/lib/utils';
import { resolveGoogleMapsPlace } from '@/lib/gmaps';
import {
  buildTransportTitle,
  VALID_TRANSPORT_MODES,
  TransportModeType,
} from '@/lib/transport';
import { TransportMode } from '@prisma/client';

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const slotId = String(body.slotId || '').trim();
    let title = String(body.title || '').trim();
    const description = body.description
      ? String(body.description).trim()
      : null;
    const googleMapsUrl = body.googleMapsUrl
      ? String(body.googleMapsUrl).trim()
      : null;
    const bookingText = body.bookingText
      ? String(body.bookingText).trim()
      : null;
    let thumbnailUrl = body.thumbnailUrl
      ? String(body.thumbnailUrl).trim()
      : null;
    let placeAddress = body.placeAddress
      ? String(body.placeAddress).trim()
      : null;
    let placeMeta = body.placeMeta ? String(body.placeMeta).trim() : null;

    if (!slotId) {
      return NextResponse.json(
        { error: 'Slot ID is required.' },
        { status: 400 }
      );
    }

    if (googleMapsUrl && !isValidGoogleMapsUrl(googleMapsUrl)) {
      return NextResponse.json(
        {
          error:
            'Invalid Google Maps link. Please enter a valid URL (e.g. https://maps.google.com/... or https://maps.app.goo.gl/...).',
        },
        { status: 400 }
      );
    }

    const slot = await prisma.itinerarySlot.findFirst({
      where: {
        id: slotId,
        planDay: {
          plan: {
            trip: {
              userId: user.id,
            },
          },
        },
      },
      include: {
        options: true,
      },
    });

    if (!slot) {
      return NextResponse.json({ error: 'Slot not found.' }, { status: 404 });
    }

    if (
      (slot.category === 'FOOD' || slot.category === 'ACCOMMODATION') &&
      !googleMapsUrl &&
      !title
    ) {
      return NextResponse.json(
        {
          error:
            slot.category === 'ACCOMMODATION'
              ? 'Please provide a Google Maps link for this accommodation option.'
              : 'Please provide a Google Maps link for this meal option.',
        },
        { status: 400 }
      );
    }

    // Automatically populate name, thumbnail picture, address, and rating/category from Google Maps URL
    if (googleMapsUrl && (!title || !thumbnailUrl)) {
      const resolved = await resolveGoogleMapsPlace(googleMapsUrl);
      if (!title) {
        title = resolved.title;
      }
      if (!thumbnailUrl && resolved.thumbnailUrl) {
        thumbnailUrl = resolved.thumbnailUrl;
      }
      if (!placeAddress && resolved.placeAddress) {
        placeAddress = resolved.placeAddress;
      }
      if (!placeMeta && resolved.placeMeta) {
        placeMeta = resolved.placeMeta;
      }
    }

    const rawTransportMode = body.transportMode
      ? (String(body.transportMode).toUpperCase() as TransportModeType)
      : null;
    const transportMode: TransportMode | null =
      slot.category === 'TRANSPORT' &&
      rawTransportMode &&
      VALID_TRANSPORT_MODES.includes(rawTransportMode)
        ? (rawTransportMode as TransportMode)
        : null;
    const transportFrom =
      slot.category === 'TRANSPORT' && body.transportFrom
        ? String(body.transportFrom).trim()
        : null;
    const transportTo =
      slot.category === 'TRANSPORT' && body.transportTo
        ? String(body.transportTo).trim()
        : null;
    const transportNumber =
      slot.category === 'TRANSPORT' &&
      (transportMode === 'FLIGHT' || transportMode === 'TRAIN') &&
      body.transportNumber
        ? String(body.transportNumber).trim()
        : null;

    if (
      slot.category === 'TRANSPORT' &&
      !title &&
      (transportMode || transportFrom || transportTo || transportNumber)
    ) {
      title = buildTransportTitle({
        transportMode,
        transportFrom,
        transportTo,
        transportNumber,
      });
    }

    if (!title) {
      return NextResponse.json(
        { error: 'Option Title or Google Maps link is required.' },
        { status: 400 }
      );
    }

    const hasFinalized = slot.options.some((o) => o.status === 'FINALIZED');
    const nextOrder =
      slot.options.length > 0
        ? Math.max(...slot.options.map((o) => o.sortOrder)) + 1
        : 1;

    const status =
      hasFinalized && body.asArchivedBackup ? 'ARCHIVED' : 'CANDIDATE';

    const option = await prisma.slotOption.create({
      data: {
        slotId,
        title,
        description,
        googleMapsUrl,
        thumbnailUrl,
        placeAddress,
        placeMeta,
        bookingText,
        transportMode,
        transportFrom,
        transportTo,
        transportNumber,
        status,
        sortOrder: nextOrder,
      },
      include: {
        attachments: true,
      },
    });

    return NextResponse.json({ option }, { status: 201 });
  } catch (error) {
    console.error('Create option error:', error);
    return NextResponse.json(
      { error: 'Failed to create option.' },
      { status: 500 }
    );
  }
}
