import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ tripId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId } = await params;

  const trip = await prisma.trip.findFirst({
    where: { id: tripId, userId: user.id },
    include: {
      plans: true,
    },
  });

  if (!trip) {
    return NextResponse.json({ error: 'Trip not found.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const sourcePlanId = body.sourcePlanId
      ? String(body.sourcePlanId).trim()
      : null;
    const rawName = String(body.name || '').trim();
    const description = body.description
      ? String(body.description).trim()
      : null;

    if (sourcePlanId) {
      // Deep clone existing plan
      const sourcePlan = await prisma.tripPlan.findFirst({
        where: { id: sourcePlanId, tripId: trip.id },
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
                      attachments: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!sourcePlan) {
        return NextResponse.json(
          { error: 'Source plan not found.' },
          { status: 404 }
        );
      }

      const cloneName = rawName || `${sourcePlan.name} (Copy)`;

      const clonedPlan = await prisma.$transaction(async (tx) => {
        const newPlan = await tx.tripPlan.create({
          data: {
            tripId: trip.id,
            name: cloneName,
            description: description ?? sourcePlan.description,
            isPrimary: false,
          },
        });

        for (const day of sourcePlan.days) {
          const newDay = await tx.planDay.create({
            data: {
              planId: newPlan.id,
              dayNumber: day.dayNumber,
              title: day.title,
              notes: day.notes,
            },
          });

          for (const slot of day.slots) {
            const newSlot = await tx.itinerarySlot.create({
              data: {
                planDayId: newDay.id,
                category: slot.category,
                foodType: slot.foodType,
                slotTitle: slot.slotTitle,
                sortOrder: slot.sortOrder,
                startTime: slot.startTime,
                endTime: slot.endTime,
              },
            });

            for (const opt of slot.options) {
              const newOpt = await tx.slotOption.create({
                data: {
                  slotId: newSlot.id,
                  title: opt.title,
                  description: opt.description,
                  googleMapsUrl: opt.googleMapsUrl,
                  thumbnailUrl: opt.thumbnailUrl,
                  placeAddress: opt.placeAddress,
                  placeMeta: opt.placeMeta,
                  bookingText: opt.bookingText,
                  transportMode: opt.transportMode,
                  transportFrom: opt.transportFrom,
                  transportTo: opt.transportTo,
                  transportNumber: opt.transportNumber,
                  status: opt.status,
                  sortOrder: opt.sortOrder,
                },
              });

              for (const att of opt.attachments) {
                await tx.bookingAttachment.create({
                  data: {
                    optionId: newOpt.id,
                    fileName: att.fileName,
                    fileUrl: att.fileUrl,
                    mimeType: att.mimeType,
                    fileSizeBytes: att.fileSizeBytes,
                    externalProvider: att.externalProvider,
                    externalMetadata: att.externalMetadata ?? undefined,
                  },
                });
              }
            }
          }
        }

        return newPlan;
      });

      return NextResponse.json({ plan: clonedPlan }, { status: 201 });
    }

    // Create fresh plan version with persistent Accommodation + 4 default meal slots per day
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

    const planName = rawName || `Plan ${trip.plans.length + 1}`;
    const createdPlan = await prisma.$transaction(async (tx) => {
      const p = await tx.tripPlan.create({
        data: {
          tripId: trip.id,
          name: planName,
          description,
          isPrimary: trip.plans.length === 0,
        },
      });

      for (let d = 1; d <= trip.durationDays; d++) {
        const createdDay = await tx.planDay.create({
          data: {
            planId: p.id,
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

      return p;
    });

    return NextResponse.json({ plan: createdPlan }, { status: 201 });
  } catch (error) {
    console.error('Create/Clone plan error:', error);
    return NextResponse.json(
      { error: 'Failed to create plan version.' },
      { status: 500 }
    );
  }
}
