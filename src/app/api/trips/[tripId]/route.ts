import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { formatDateRange, sortDaySlots } from '@/lib/utils';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ tripId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId } = await params;

  const trip = await prisma.trip.findFirst({
    where: {
      id: tripId,
      userId: user.id,
    },
    include: {
      plans: {
        orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        include: {
          days: {
            orderBy: { dayNumber: 'asc' },
            include: {
              slots: {
                orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
                include: {
                  options: {
                    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
                    include: {
                      attachments: {
                        orderBy: { createdAt: 'asc' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!trip) {
    return NextResponse.json({ error: 'Trip not found.' }, { status: 404 });
  }

  for (const plan of trip.plans) {
    for (const day of plan.days) {
      day.slots = sortDaySlots(day.slots);
    }
  }

  return NextResponse.json({ trip });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ tripId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId } = await params;

  const existingTrip = await prisma.trip.findFirst({
    where: { id: tripId, userId: user.id },
    include: {
      plans: {
        include: {
          days: {
            orderBy: { dayNumber: 'asc' },
          },
        },
      },
    },
  });

  if (!existingTrip) {
    return NextResponse.json({ error: 'Trip not found.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const destination =
      body.destination !== undefined
        ? String(body.destination).trim()
        : existingTrip.destination;
    if (!destination) {
      return NextResponse.json(
        { error: 'Destination cannot be empty.' },
        { status: 400 }
      );
    }

    const title =
      body.title !== undefined
        ? String(body.title).trim() || `Trip to ${destination}`
        : existingTrip.title;

    const notes =
      body.notes !== undefined
        ? body.notes
          ? String(body.notes).trim()
          : null
        : existingTrip.notes;

    const isOpenPeriod =
      body.isOpenPeriod !== undefined
        ? Boolean(body.isOpenPeriod)
        : existingTrip.isOpenPeriod;

    const normalizedDest = destination.toLowerCase();

    let startDate: Date | null = existingTrip.startDate;
    let endDate: Date | null = existingTrip.endDate;
    let durationDays = existingTrip.durationDays;
    let openPeriodLabel = existingTrip.openPeriodLabel;

    if (isOpenPeriod) {
      startDate = null;
      endDate = null;
      durationDays = Math.max(
        1,
        Math.min(60, Number(body.durationDays) || existingTrip.durationDays)
      );
      openPeriodLabel =
        body.openPeriodLabel !== undefined
          ? String(body.openPeriodLabel).trim() || 'OPEN'
          : existingTrip.openPeriodLabel;

      const conflict = await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM trips
        WHERE user_id = ${user.id}::uuid
          AND id <> ${tripId}::uuid
          AND is_open_period = TRUE
          AND normalized_destination = ${normalizedDest}
          AND duration_days = ${durationDays}
          AND LOWER(TRIM(open_period_label)) = ${openPeriodLabel.toLowerCase()}
        LIMIT 1
      `;

      if (conflict.length > 0) {
        return NextResponse.json(
          {
            error: `Another open-period trip to "${destination}" (${durationDays} days, "${openPeriodLabel}") already exists.`,
          },
          { status: 409 }
        );
      }
    } else {
      const rawStart =
        body.startDate !== undefined
          ? String(body.startDate).trim()
          : existingTrip.startDate
          ? existingTrip.startDate.toISOString().split('T')[0]
          : '';
      const rawEnd =
        body.endDate !== undefined
          ? String(body.endDate).trim()
          : existingTrip.endDate
          ? existingTrip.endDate.toISOString().split('T')[0]
          : '';

      if (!rawStart || !rawEnd) {
        return NextResponse.json(
          { error: 'Start date and end date are required for fixed-date mode.' },
          { status: 400 }
        );
      }

      const parsedStart = parseISO(rawStart);
      const parsedEnd = parseISO(rawEnd);

      if (isNaN(parsedStart.getTime()) || isNaN(parsedEnd.getTime())) {
        return NextResponse.json(
          { error: 'Invalid date format.' },
          { status: 400 }
        );
      }

      if (parsedEnd < parsedStart) {
        return NextResponse.json(
          { error: 'End date must be on or after start date.' },
          { status: 400 }
        );
      }

      durationDays = Math.max(
        1,
        Math.min(60, differenceInCalendarDays(parsedEnd, parsedStart) + 1)
      );
      startDate = new Date(`${rawStart}T00:00:00.000Z`);
      endDate = new Date(`${rawEnd}T00:00:00.000Z`);

      const conflict = await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM trips
        WHERE user_id = ${user.id}::uuid
          AND id <> ${tripId}::uuid
          AND is_open_period = FALSE
          AND normalized_destination = ${normalizedDest}
          AND start_date = ${startDate}::date
          AND end_date = ${endDate}::date
        LIMIT 1
      `;

      if (conflict.length > 0) {
        return NextResponse.json(
          {
            error: `Another trip to "${destination}" for ${formatDateRange(
              startDate,
              endDate
            )} already exists.`,
          },
          { status: 409 }
        );
      }
    }

    const updatedTrip = await prisma.$transaction(async (tx) => {
      const t = await tx.trip.update({
        where: { id: tripId },
        data: {
          title,
          destination,
          notes,
          isOpenPeriod,
          startDate,
          endDate,
          durationDays,
          openPeriodLabel,
        },
      });

      const DEFAULT_DAY_SLOTS: Array<{
        category: 'ACCOMMODATION' | 'FOOD';
        type: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'OTHERS' | null;
        title: string;
        order: number;
      }> = [
        {
          category: 'ACCOMMODATION',
          type: null,
          title: 'Accommodation / Stay',
          order: 0,
        },
        { category: 'FOOD', type: 'BREAKFAST', title: 'Breakfast', order: 10 },
        { category: 'FOOD', type: 'LUNCH', title: 'Lunch', order: 20 },
        { category: 'FOOD', type: 'DINNER', title: 'Dinner', order: 30 },
        {
          category: 'FOOD',
          type: 'OTHERS',
          title: 'Coffee / Snacks / Others',
          order: 40,
        },
      ];

      // Ensure every plan has at least 1..durationDays days (preserve existing days & slots!)
      for (const plan of existingTrip.plans) {
        const existingNumbers = new Set(plan.days.map((d) => d.dayNumber));
        for (let d = 1; d <= durationDays; d++) {
          if (!existingNumbers.has(d)) {
            const createdDay = await tx.planDay.create({
              data: {
                planId: plan.id,
                dayNumber: d,
                title: `Day ${d}`,
              },
            });
            for (const s of DEFAULT_DAY_SLOTS) {
              await tx.itinerarySlot.create({
                data: {
                  planDayId: createdDay.id,
                  category: s.category,
                  foodType: s.type,
                  slotTitle: s.title,
                  sortOrder: s.order,
                },
              });
            }
          }
        }
      }

      return t;
    });

    return NextResponse.json({ trip: updatedTrip });
  } catch (error) {
    console.error('Update trip error:', error);
    return NextResponse.json(
      { error: 'Failed to update trip.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ tripId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId } = await params;

  const existing = await prisma.trip.findFirst({
    where: { id: tripId, userId: user.id },
  });

  if (!existing) {
    return NextResponse.json({ error: 'Trip not found.' }, { status: 404 });
  }

  await prisma.trip.delete({ where: { id: tripId } });
  return NextResponse.json({ ok: true });
}
