import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { validateDaySlotOrder } from '@/lib/utils';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ tripId: string; planId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId, planId } = await params;

  const plan = await prisma.tripPlan.findFirst({
    where: { id: planId, tripId, trip: { userId: user.id } },
    include: {
      trip: true,
      days: {
        orderBy: { dayNumber: 'asc' },
      },
    },
  });

  if (!plan) {
    return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  }

  try {
    const body = await req.json();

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

    // Add a new day at the end of the plan with persistent Accommodation + 4 default meal slots
    const nextDayNum =
      plan.days.length > 0
        ? Math.max(...plan.days.map((d) => d.dayNumber)) + 1
        : 1;

    const newDay = await prisma.$transaction(async (tx) => {
      const d = await tx.planDay.create({
        data: {
          planId,
          dayNumber: nextDayNum,
          title: body.title ? String(body.title).trim() : `Day ${nextDayNum}`,
          notes: body.notes ? String(body.notes).trim() : null,
        },
      });

      for (const s of DEFAULT_DAY_SLOTS) {
        await tx.itinerarySlot.create({
          data: {
            planDayId: d.id,
            category: s.category,
            foodType: s.type,
            slotTitle: s.title,
            sortOrder: s.order,
          },
        });
      }

      if (plan.trip.isOpenPeriod && nextDayNum > plan.trip.durationDays) {
        await tx.trip.update({
          where: { id: tripId },
          data: { durationDays: nextDayNum },
        });
      }

      return d;
    });

    return NextResponse.json({ day: newDay }, { status: 201 });
  } catch (error) {
    console.error('Add day error:', error);
    return NextResponse.json({ error: 'Failed to add day.' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ tripId: string; planId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId, planId } = await params;
  const body = await req.json();
  const dayId = String(body.dayId || '').trim();

  const day = await prisma.planDay.findFirst({
    where: {
      id: dayId,
      planId,
      plan: { tripId, trip: { userId: user.id } },
    },
    include: {
      slots: {
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      },
    },
  });

  if (!day) {
    return NextResponse.json({ error: 'Day not found.' }, { status: 404 });
  }

  if (body.action === 'reorderDaySlots') {
    const orderedSlotIds: string[] = Array.isArray(body.orderedSlotIds)
      ? body.orderedSlotIds.map((id: unknown) => String(id))
      : [];
    const movedSlotId = body.movedSlotId ? String(body.movedSlotId) : undefined;

    const slotById = new Map(day.slots.map((s) => [s.id, s]));
    const orderedSlots = orderedSlotIds
      .map((id) => slotById.get(id))
      .filter((s): s is NonNullable<typeof s> => Boolean(s));

    // Append any slots in the day not explicitly included in orderedSlotIds
    for (const s of day.slots) {
      if (!orderedSlotIds.includes(s.id)) {
        if (s.category === 'ACCOMMODATION') {
          orderedSlots.unshift(s);
        } else {
          orderedSlots.push(s);
        }
      }
    }

    const validation = validateDaySlotOrder(orderedSlots, movedSlotId);
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error || 'Invalid slot order.' },
        { status: 400 }
      );
    }

    await prisma.$transaction(
      orderedSlots.map((s, idx) =>
        prisma.itinerarySlot.update({
          where: { id: s.id },
          data: {
            sortOrder: s.category === 'ACCOMMODATION' ? idx : (idx + 1) * 10,
          },
        })
      )
    );

    return NextResponse.json({ ok: true });
  }

  const updated = await prisma.planDay.update({
    where: { id: day.id },
    data: {
      title:
        body.title !== undefined
          ? body.title
            ? String(body.title).trim()
            : null
          : day.title,
      notes:
        body.notes !== undefined
          ? body.notes
            ? String(body.notes).trim()
            : null
          : day.notes,
    },
  });

  return NextResponse.json({ day: updated });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ tripId: string; planId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId, planId } = await params;
  const dayId = req.nextUrl.searchParams.get('dayId');
  if (!dayId) {
    return NextResponse.json({ error: 'dayId is required.' }, { status: 400 });
  }

  const days = await prisma.planDay.findMany({
    where: {
      planId,
      plan: { tripId, trip: { userId: user.id } },
    },
    orderBy: { dayNumber: 'asc' },
  });

  if (days.length <= 1) {
    return NextResponse.json(
      { error: 'A plan must have at least 1 day.' },
      { status: 400 }
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.planDay.delete({ where: { id: dayId } });
    const remaining = days.filter((d) => d.id !== dayId);
    // Temporarily offset dayNumbers to avoid unique constraint collision during renumbering
    for (let i = 0; i < remaining.length; i++) {
      await tx.planDay.update({
        where: { id: remaining[i].id },
        data: { dayNumber: 1000 + i + 1 },
      });
    }
    for (let i = 0; i < remaining.length; i++) {
      await tx.planDay.update({
        where: { id: remaining[i].id },
        data: { dayNumber: i + 1 },
      });
    }
  });

  return NextResponse.json({ ok: true });
}
