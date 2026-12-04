import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatTimeFromDate, sortDaySlots } from '@/lib/utils';
import TripWorkspaceClient from '@/components/TripWorkspaceClient';

export const dynamic = 'force-dynamic';

export default async function TripWorkspacePage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  if (!user.emailVerifiedAt) {
    redirect('/verify-email');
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
    notFound();
  }

  const serializedTrip = {
    id: trip.id,
    title: trip.title,
    destination: trip.destination,
    isOpenPeriod: trip.isOpenPeriod,
    startDate: trip.startDate ? trip.startDate.toISOString().split('T')[0] : null,
    endDate: trip.endDate ? trip.endDate.toISOString().split('T')[0] : null,
    durationDays: trip.durationDays,
    openPeriodLabel: trip.openPeriodLabel,
    notes: trip.notes,
    plans: trip.plans.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      isPrimary: p.isPrimary,
      days: p.days.map((d) => ({
        id: d.id,
        dayNumber: d.dayNumber,
        title: d.title,
        notes: d.notes,
        slots: sortDaySlots(d.slots).map((s) => ({
          id: s.id,
          planDayId: s.planDayId,
          category: s.category,
          foodType: s.foodType,
          slotTitle: s.slotTitle,
          sortOrder: s.sortOrder,
          startTime: formatTimeFromDate(s.startTime),
          endTime: formatTimeFromDate(s.endTime),
          options: s.options.map((o) => ({
            id: o.id,
            slotId: o.slotId,
            title: o.title,
            description: o.description,
            googleMapsUrl: o.googleMapsUrl,
            thumbnailUrl: o.thumbnailUrl,
            placeAddress: o.placeAddress,
            placeMeta: o.placeMeta,
            bookingText: o.bookingText,
            transportMode: o.transportMode,
            transportFrom: o.transportFrom,
            transportTo: o.transportTo,
            transportNumber: o.transportNumber,
            status: o.status,
            sortOrder: o.sortOrder,
            attachments: o.attachments.map((a) => ({
              id: a.id,
              optionId: a.optionId,
              fileName: a.fileName,
              fileUrl: a.fileUrl,
              mimeType: a.mimeType,
              fileSizeBytes: a.fileSizeBytes,
            })),
          })),
        })),
      })),
    })),
  };

  return (
    <TripWorkspaceClient
      initialTrip={serializedTrip}
      user={{
        id: user.id,
        email: user.email,
        name: user.name,
      }}
    />
  );
}
