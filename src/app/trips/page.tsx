import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import TripsDashboardClient from '@/components/TripsDashboardClient';

export const dynamic = 'force-dynamic';

export default async function TripsDashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  if (!user.emailVerifiedAt) {
    redirect('/verify-email');
  }

  const trips = await prisma.trip.findMany({
    where: { userId: user.id },
    include: {
      plans: {
        orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
        include: {
          days: {
            include: {
              slots: {
                include: {
                  options: {
                    select: {
                      id: true,
                      status: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const serializedTrips = trips.map((t) => {
    const primaryPlan = t.plans[0];
    let transitCount = 0;
    let transitFinalized = 0;
    let lodgingCount = 0;
    let diningCount = 0;
    let diningFinalized = 0;
    let activityCount = 0;
    let totalFinalized = 0;
    let totalBackups = 0;
    let totalPending = 0;

    if (primaryPlan) {
      for (const day of primaryPlan.days) {
        for (const slot of day.slots) {
          const hasFinalized = slot.options.some(
            (o) => o.status === 'FINALIZED'
          );
          const archivedInSlot = slot.options.filter(
            (o) => o.status === 'ARCHIVED'
          ).length;
          const candidatesInSlot = slot.options.filter(
            (o) => o.status === 'CANDIDATE'
          ).length;

          if (hasFinalized) {
            totalFinalized += 1;
          } else if (candidatesInSlot > 0) {
            totalPending += 1;
          }
          totalBackups += archivedInSlot;

          if (slot.category === 'TRANSPORT') {
            transitCount += 1;
            if (hasFinalized) transitFinalized += 1;
          } else if (slot.category === 'ACCOMMODATION') {
            lodgingCount += 1;
          } else if (slot.category === 'FOOD') {
            diningCount += 1;
            if (hasFinalized) diningFinalized += 1;
          } else if (slot.category === 'ACTIVITIES') {
            activityCount += 1;
          }
        }
      }
    }

    return {
      id: t.id,
      title: t.title,
      destination: t.destination,
      isOpenPeriod: t.isOpenPeriod,
      startDate: t.startDate ? t.startDate.toISOString().split('T')[0] : null,
      endDate: t.endDate ? t.endDate.toISOString().split('T')[0] : null,
      durationDays: t.durationDays,
      openPeriodLabel: t.openPeriodLabel,
      notes: t.notes,
      createdAt: t.createdAt.toISOString(),
      plans: t.plans.map((p) => ({
        id: p.id,
        name: p.name,
        isPrimary: p.isPrimary,
        _count: { days: p.days.length },
      })),
      metrics: {
        transitCount,
        transitFinalized,
        lodgingCount,
        diningCount,
        diningFinalized,
        activityCount,
        totalFinalized,
        totalBackups,
        totalPending,
      },
    };
  });

  return (
    <TripsDashboardClient
      user={{
        id: user.id,
        email: user.email,
        name: user.name,
      }}
      initialTrips={serializedTrips}
    />
  );
}
