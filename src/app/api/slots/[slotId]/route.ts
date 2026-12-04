import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { parseTimeToDate } from '@/lib/utils';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slotId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { slotId } = await params;

  // Step 1: Verify slot_id belongs to a trip owned by the authenticated user
  const existingSlot = await prisma.itinerarySlot.findFirst({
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
      planDay: true,
    },
  });

  if (!existingSlot) {
    return NextResponse.json({ error: 'Slot not found.' }, { status: 404 });
  }

  try {
    const body = await req.json();

    /**
     * Section 6.1: Atomic Finalization Mutation (finalizeSlotOption)
     */
    if (body.action === 'finalizeOption') {
      const optionId = String(body.optionId || '').trim();
      const targetOption = existingSlot.options.find((o) => o.id === optionId);
      if (!targetOption) {
        return NextResponse.json(
          { error: 'Option not found in this slot.' },
          { status: 404 }
        );
      }

      const updatedSlot = await prisma.$transaction(async (tx) => {
        // First archive all other options (including any currently FINALIZED option so unique index is respected)
        await tx.slotOption.updateMany({
          where: {
            slotId,
            id: { not: optionId },
          },
          data: {
            status: 'ARCHIVED',
            updatedAt: new Date(),
          },
        });

        // Promote target option to FINALIZED
        await tx.slotOption.update({
          where: { id: optionId },
          data: {
            status: 'FINALIZED',
            updatedAt: new Date(),
          },
        });

        return tx.itinerarySlot.findUnique({
          where: { id: slotId },
          include: {
            options: {
              orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
              include: { attachments: true },
            },
          },
        });
      });

      const finalizedOption =
        updatedSlot?.options.find((o) => o.status === 'FINALIZED') || null;
      const archivedCount =
        updatedSlot?.options.filter((o) => o.status === 'ARCHIVED').length || 0;

      return NextResponse.json({
        slot: updatedSlot,
        finalizedOption,
        archivedCount,
      });
    }

    /**
     * Section 6.2: Reopen Brainstorming Mutation (unfinalizeSlot)
     */
    if (body.action === 'unfinalizeSlot') {
      const updatedSlot = await prisma.$transaction(async (tx) => {
        await tx.slotOption.updateMany({
          where: { slotId },
          data: {
            status: 'CANDIDATE',
            updatedAt: new Date(),
          },
        });

        return tx.itinerarySlot.findUnique({
          where: { id: slotId },
          include: {
            options: {
              orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
              include: { attachments: true },
            },
          },
        });
      });

      return NextResponse.json({ slot: updatedSlot });
    }

    /**
     * Move slot (or its options for default meal/stay slots) to another day in the same plan
     */
    if (body.action === 'moveToDay') {
      const targetDayId = String(body.targetDayId || '').trim();
      if (!targetDayId || targetDayId === existingSlot.planDayId) {
        return NextResponse.json(
          { error: 'Please select a different target day.' },
          { status: 400 }
        );
      }

      const targetDay = await prisma.planDay.findFirst({
        where: {
          id: targetDayId,
          planId: existingSlot.planDay.planId,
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

      const sameCategoryCountOnSourceDay = await prisma.itinerarySlot.count({
        where: {
          planDayId: existingSlot.planDayId,
          category: existingSlot.category,
          foodType: existingSlot.foodType,
        },
      });

      const isSingleDefaultType =
        sameCategoryCountOnSourceDay === 1 &&
        (existingSlot.category === 'ACCOMMODATION' ||
          existingSlot.category === 'FOOD');

      const matchingTargetSlot = isSingleDefaultType
        ? targetDay.slots.find(
            (s) =>
              s.category === existingSlot.category &&
              s.foodType === existingSlot.foodType
          )
        : undefined;

      if (matchingTargetSlot) {
        if (existingSlot.options.length === 0) {
          return NextResponse.json(
            {
              error: `This ${
                existingSlot.slotTitle || existingSlot.category
              } slot has no options yet. Add an option first or move a populated slot.`,
            },
            { status: 400 }
          );
        }

        await prisma.$transaction(async (tx) => {
          const targetHasFinalized = matchingTargetSlot.options.some(
            (o) => o.status === 'FINALIZED'
          );
          const sourceHasFinalized = existingSlot.options.some(
            (o) => o.status === 'FINALIZED'
          );

          let baseSort =
            matchingTargetSlot.options.length > 0
              ? Math.max(...matchingTargetSlot.options.map((o) => o.sortOrder))
              : 0;

          if (!targetHasFinalized && sourceHasFinalized) {
            await tx.slotOption.updateMany({
              where: { slotId: matchingTargetSlot.id },
              data: { status: 'ARCHIVED' },
            });
          }

          for (const opt of existingSlot.options) {
            baseSort += 1;
            let nextStatus = opt.status;
            if (targetHasFinalized) {
              nextStatus = 'ARCHIVED';
            } else if (sourceHasFinalized && opt.status !== 'FINALIZED') {
              nextStatus = 'ARCHIVED';
            }

            await tx.slotOption.update({
              where: { id: opt.id },
              data: {
                slotId: matchingTargetSlot.id,
                sortOrder: baseSort,
                status: nextStatus,
              },
            });
          }
        });

        return NextResponse.json({
          ok: true,
          targetDayNumber: targetDay.dayNumber,
        });
      }

      // Otherwise move the slot record directly to targetDay at a valid chronological sortOrder
      let nextOrder =
        targetDay.slots.length > 0
          ? Math.max(...targetDay.slots.map((s) => s.sortOrder)) + 10
          : 10;

      if (existingSlot.category === 'ACCOMMODATION') {
        nextOrder = 0;
      } else if (
        existingSlot.category === 'FOOD' &&
        existingSlot.foodType === 'BREAKFAST'
      ) {
        const lunchOrDinner = targetDay.slots.filter(
          (s) =>
            s.category === 'FOOD' &&
            (s.foodType === 'LUNCH' || s.foodType === 'DINNER')
        );
        if (lunchOrDinner.length > 0) {
          nextOrder = Math.max(
            1,
            Math.min(...lunchOrDinner.map((s) => s.sortOrder)) - 1
          );
        }
      } else if (
        existingSlot.category === 'FOOD' &&
        existingSlot.foodType === 'LUNCH'
      ) {
        const dinners = targetDay.slots.filter(
          (s) => s.category === 'FOOD' && s.foodType === 'DINNER'
        );
        if (dinners.length > 0) {
          nextOrder = Math.max(
            2,
            Math.min(...dinners.map((s) => s.sortOrder)) - 1
          );
        }
      }

      const movedSlot = await prisma.itinerarySlot.update({
        where: { id: slotId },
        data: {
          planDayId: targetDay.id,
          sortOrder: nextOrder,
        },
      });

      return NextResponse.json({
        ok: true,
        slot: movedSlot,
        targetDayNumber: targetDay.dayNumber,
      });
    }

    // Standard slot metadata update
    const slotTitle =
      body.slotTitle !== undefined
        ? body.slotTitle
          ? String(body.slotTitle).trim()
          : null
        : existingSlot.slotTitle;

    const startTime =
      body.startTime !== undefined
        ? parseTimeToDate(body.startTime)
        : existingSlot.startTime;

    const endTime =
      body.endTime !== undefined
        ? parseTimeToDate(body.endTime)
        : existingSlot.endTime;

    const sortOrder =
      body.sortOrder !== undefined
        ? Number(body.sortOrder)
        : existingSlot.sortOrder;

    const updatedSlot = await prisma.itinerarySlot.update({
      where: { id: slotId },
      data: {
        slotTitle,
        startTime,
        endTime,
        sortOrder,
      },
      include: {
        options: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          include: { attachments: true },
        },
      },
    });

    return NextResponse.json({ slot: updatedSlot });
  } catch (error) {
    console.error('Update slot error:', error);
    return NextResponse.json(
      { error: 'Failed to update slot.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ slotId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { slotId } = await params;

  const existingSlot = await prisma.itinerarySlot.findFirst({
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
  });

  if (!existingSlot) {
    return NextResponse.json({ error: 'Slot not found.' }, { status: 404 });
  }

  await prisma.itinerarySlot.delete({ where: { id: slotId } });
  return NextResponse.json({ ok: true });
}
