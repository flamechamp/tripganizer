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

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ optionId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { optionId } = await params;

  const existing = await prisma.slotOption.findFirst({
    where: {
      id: optionId,
      slot: {
        planDay: {
          plan: {
            trip: {
              userId: user.id,
            },
          },
        },
      },
    },
    include: {
      slot: {
        include: {
          planDay: true,
        },
      },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Option not found.' }, { status: 404 });
  }

  try {
    const body = await req.json();

    if (body.action === 'moveToDay') {
      const targetDayId = String(body.targetDayId || '').trim();
      if (!targetDayId || targetDayId === existing.slot.planDayId) {
        return NextResponse.json(
          { error: 'Please select a different target day.' },
          { status: 400 }
        );
      }

      const targetDay = await prisma.planDay.findFirst({
        where: {
          id: targetDayId,
          planId: existing.slot.planDay.planId,
        },
        include: {
          slots: {
            orderBy: { sortOrder: 'asc' },
            include: { options: true },
          },
        },
      });

      if (!targetDay) {
        return NextResponse.json(
          { error: 'Target day not found in this plan.' },
          { status: 404 }
        );
      }

      const movedOption = await prisma.$transaction(async (tx) => {
        let targetSlot = targetDay.slots.find((s) => {
          if (
            existing.slot.category === 'FOOD' ||
            existing.slot.category === 'ACCOMMODATION'
          ) {
            return (
              s.category === existing.slot.category &&
              s.foodType === existing.slot.foodType
            );
          }
          return (
            s.category === existing.slot.category &&
            s.slotTitle === existing.slot.slotTitle
          );
        });

        if (!targetSlot) {
          const nextSlotOrder =
            existing.slot.category === 'ACCOMMODATION'
              ? 0
              : targetDay.slots.length > 0
              ? Math.max(...targetDay.slots.map((s) => s.sortOrder)) + 10
              : 10;

          const createdSlot = await tx.itinerarySlot.create({
            data: {
              planDayId: targetDay.id,
              category: existing.slot.category,
              foodType: existing.slot.foodType,
              slotTitle: existing.slot.slotTitle,
              sortOrder: nextSlotOrder,
              startTime: existing.slot.startTime,
              endTime: existing.slot.endTime,
            },
            include: { options: true },
          });
          targetSlot = createdSlot;
        }

        const targetHasFinalized = targetSlot.options.some(
          (o) => o.status === 'FINALIZED'
        );
        const nextOptOrder =
          targetSlot.options.length > 0
            ? Math.max(...targetSlot.options.map((o) => o.sortOrder)) + 1
            : 1;

        let nextStatus = existing.status;
        if (targetHasFinalized) {
          nextStatus = 'ARCHIVED';
        } else if (existing.status === 'FINALIZED') {
          await tx.slotOption.updateMany({
            where: { slotId: targetSlot.id },
            data: { status: 'ARCHIVED' },
          });
        }

        return tx.slotOption.update({
          where: { id: optionId },
          data: {
            slotId: targetSlot.id,
            sortOrder: nextOptOrder,
            status: nextStatus,
          },
          include: { attachments: true },
        });
      });

      return NextResponse.json({
        ok: true,
        option: movedOption,
        targetDayNumber: targetDay.dayNumber,
      });
    }

    const googleMapsUrl =
      body.googleMapsUrl !== undefined
        ? body.googleMapsUrl
          ? String(body.googleMapsUrl).trim()
          : null
        : existing.googleMapsUrl;

    if (googleMapsUrl && !isValidGoogleMapsUrl(googleMapsUrl)) {
      return NextResponse.json(
        {
          error:
            'Invalid Google Maps link. Please enter a valid URL (e.g. https://maps.google.com/... or https://maps.app.goo.gl/...).',
        },
        { status: 400 }
      );
    }

    let title =
      body.title !== undefined
        ? String(body.title).trim()
        : existing.title;

    let thumbnailUrl =
      body.thumbnailUrl !== undefined
        ? body.thumbnailUrl
          ? String(body.thumbnailUrl).trim()
          : null
        : existing.thumbnailUrl;

    let placeAddress =
      body.placeAddress !== undefined
        ? body.placeAddress
          ? String(body.placeAddress).trim()
          : null
        : existing.placeAddress;

    let placeMeta =
      body.placeMeta !== undefined
        ? body.placeMeta
          ? String(body.placeMeta).trim()
          : null
        : existing.placeMeta;

    const urlChanged =
      googleMapsUrl && googleMapsUrl !== existing.googleMapsUrl;

    if (
      googleMapsUrl &&
      (urlChanged || !title || !thumbnailUrl) &&
      body.thumbnailUrl === undefined
    ) {
      const resolved = await resolveGoogleMapsPlace(googleMapsUrl);
      if (urlChanged || !title) {
        title = resolved.title;
      }
      if (resolved.thumbnailUrl) {
        thumbnailUrl = resolved.thumbnailUrl;
      }
      if (resolved.placeAddress) {
        placeAddress = resolved.placeAddress;
      }
      if (resolved.placeMeta) {
        placeMeta = resolved.placeMeta;
      }
    }

    const rawTransportMode =
      body.transportMode !== undefined
        ? body.transportMode
          ? (String(body.transportMode).toUpperCase() as TransportModeType)
          : null
        : existing.transportMode;

    const transportMode: TransportMode | null =
      existing.slot.category === 'TRANSPORT' &&
      rawTransportMode &&
      VALID_TRANSPORT_MODES.includes(rawTransportMode as TransportModeType)
        ? (rawTransportMode as TransportMode)
        : null;

    const transportFrom =
      existing.slot.category === 'TRANSPORT'
        ? body.transportFrom !== undefined
          ? body.transportFrom
            ? String(body.transportFrom).trim()
            : null
          : existing.transportFrom
        : null;

    const transportTo =
      existing.slot.category === 'TRANSPORT'
        ? body.transportTo !== undefined
          ? body.transportTo
            ? String(body.transportTo).trim()
            : null
          : existing.transportTo
        : null;

    const transportNumber =
      existing.slot.category === 'TRANSPORT' &&
      (transportMode === 'FLIGHT' || transportMode === 'TRAIN')
        ? body.transportNumber !== undefined
          ? body.transportNumber
            ? String(body.transportNumber).trim()
            : null
          : existing.transportNumber
        : null;

    if (
      existing.slot.category === 'TRANSPORT' &&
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
        { error: 'Option title or valid Google Maps link is required.' },
        { status: 400 }
      );
    }

    const description =
      body.description !== undefined
        ? body.description
          ? String(body.description).trim()
          : null
        : existing.description;

    const bookingText =
      body.bookingText !== undefined
        ? body.bookingText
          ? String(body.bookingText).trim()
          : null
        : existing.bookingText;

    const updated = await prisma.slotOption.update({
      where: { id: optionId },
      data: {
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
      },
      include: {
        attachments: true,
      },
    });

    return NextResponse.json({ option: updated });
  } catch (error) {
    console.error('Update option error:', error);
    return NextResponse.json(
      { error: 'Failed to update option.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ optionId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { optionId } = await params;

  const existing = await prisma.slotOption.findFirst({
    where: {
      id: optionId,
      slot: {
        planDay: {
          plan: {
            trip: {
              userId: user.id,
            },
          },
        },
      },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Option not found.' }, { status: 404 });
  }

  await prisma.slotOption.delete({ where: { id: optionId } });
  return NextResponse.json({ ok: true });
}
