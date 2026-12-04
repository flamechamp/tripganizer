import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { formatDateRange } from '@/lib/utils';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const trips = await prisma.trip.findMany({
    where: { userId: user.id },
    include: {
      plans: {
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          name: true,
          isPrimary: true,
          _count: {
            select: { days: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ trips });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const destination = String(body.destination || '').trim();
    if (!destination) {
      return NextResponse.json(
        { error: 'Destination is required.' },
        { status: 400 }
      );
    }

    const title = String(body.title || '').trim() || `Trip to ${destination}`;
    const isOpenPeriod = Boolean(body.isOpenPeriod);
    const notes = body.notes ? String(body.notes).trim() : null;
    const normalizedDest = destination.toLowerCase();

    let startDate: Date | null = null;
    let endDate: Date | null = null;
    let durationDays = 1;
    let openPeriodLabel = 'OPEN';

    if (isOpenPeriod) {
      durationDays = Math.max(1, Math.min(60, Number(body.durationDays) || 3));
      openPeriodLabel =
        String(body.openPeriodLabel || 'OPEN').trim() || 'OPEN';

      // Check uniqueness for Open Period: (user_id, normalized_destination, is_open_period = true, duration_days / open_period_label)
      const existingOpen = await prisma.trip.findFirst({
        where: {
          userId: user.id,
          isOpenPeriod: true,
          destination: {
            equals: destination,
            mode: 'insensitive',
          },
          openPeriodLabel: {
            equals: openPeriodLabel,
            mode: 'insensitive',
          },
          durationDays,
        },
      });

      // Also check normalized_destination raw check in case of whitespace differences
      const existingOpenNorm = await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM trips
        WHERE user_id = ${user.id}::uuid
          AND is_open_period = TRUE
          AND normalized_destination = ${normalizedDest}
          AND (
            LOWER(TRIM(open_period_label)) = ${openPeriodLabel.toLowerCase()}
          )
        LIMIT 1
      `;

      if (existingOpen || existingOpenNorm.length > 0) {
        return NextResponse.json(
          {
            error: `A trip to "${destination}" with open period "${openPeriodLabel}" (${durationDays} days) already exists. Please use a different period label or create a new Plan version inside the existing trip.`,
          },
          { status: 409 }
        );
      }
    } else {
      const rawStart = String(body.startDate || '').trim();
      const rawEnd = String(body.endDate || '').trim();

      if (!rawStart || !rawEnd) {
        return NextResponse.json(
          { error: 'Start date and end date are required for fixed-date trips.' },
          { status: 400 }
        );
      }

      const parsedStart = parseISO(rawStart);
      const parsedEnd = parseISO(rawEnd);

      if (isNaN(parsedStart.getTime()) || isNaN(parsedEnd.getTime())) {
        return NextResponse.json(
          { error: 'Invalid start or end date format.' },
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

      const existingFixed = await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM trips
        WHERE user_id = ${user.id}::uuid
          AND is_open_period = FALSE
          AND normalized_destination = ${normalizedDest}
          AND start_date = ${startDate}::date
          AND end_date = ${endDate}::date
        LIMIT 1
      `;

      if (existingFixed.length > 0) {
        return NextResponse.json(
          {
            error: `A trip to "${destination}" for ${formatDateRange(
              startDate,
              endDate
            )} already exists. Please select different dates or add a new Plan version inside the existing trip.`,
          },
          { status: 409 }
        );
      }
    }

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

    const createdTrip = await prisma.$transaction(async (tx) => {
      const trip = await tx.trip.create({
        data: {
          userId: user.id,
          title,
          destination,
          isOpenPeriod,
          startDate,
          endDate,
          durationDays,
          openPeriodLabel,
          notes,
        },
      });

      const plan = await tx.tripPlan.create({
        data: {
          tripId: trip.id,
          name: 'Plan 1',
          description: 'Primary itinerary plan',
          isPrimary: true,
        },
      });

      for (let d = 1; d <= durationDays; d++) {
        const day = await tx.planDay.create({
          data: {
            planId: plan.id,
            dayNumber: d,
            title: d === 1 ? 'Arrival & Exploration' : `Day ${d}`,
          },
        });

        for (const s of DEFAULT_DAY_SLOTS) {
          await tx.itinerarySlot.create({
            data: {
              planDayId: day.id,
              category: s.category,
              foodType: s.type,
              slotTitle: s.title,
              sortOrder: s.order,
            },
          });
        }
      }

      return trip;
    });

    return NextResponse.json({ trip: createdTrip }, { status: 201 });
  } catch (error: unknown) {
    console.error('Create trip error:', error);
    const errMsg = error instanceof Error ? error.message : '';
    if (
      errMsg.includes('idx_trips_unique_fixed_period') ||
      errMsg.includes('idx_trips_unique_open_period') ||
      errMsg.includes('Unique constraint')
    ) {
      return NextResponse.json(
        {
          error:
            'A trip with this destination and period already exists for your account.',
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create trip.' },
      { status: 500 }
    );
  }
}
