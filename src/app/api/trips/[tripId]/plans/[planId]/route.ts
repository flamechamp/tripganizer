import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ tripId: string; planId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId, planId } = await params;

  const plan = await prisma.tripPlan.findFirst({
    where: {
      id: planId,
      tripId,
      trip: { userId: user.id },
    },
  });

  if (!plan) {
    return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const name =
      body.name !== undefined
        ? String(body.name).trim() || plan.name
        : plan.name;
    const description =
      body.description !== undefined
        ? body.description
          ? String(body.description).trim()
          : null
        : plan.description;
    const isPrimary =
      body.isPrimary !== undefined ? Boolean(body.isPrimary) : plan.isPrimary;

    const updated = await prisma.$transaction(async (tx) => {
      if (isPrimary) {
        await tx.tripPlan.updateMany({
          where: { tripId, id: { not: planId } },
          data: { isPrimary: false },
        });
      }
      return tx.tripPlan.update({
        where: { id: planId },
        data: { name, description, isPrimary },
      });
    });

    return NextResponse.json({ plan: updated });
  } catch (error) {
    console.error('Update plan error:', error);
    return NextResponse.json(
      { error: 'Failed to update plan.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ tripId: string; planId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId, planId } = await params;

  const plans = await prisma.tripPlan.findMany({
    where: { tripId, trip: { userId: user.id } },
  });

  if (plans.length === 0) {
    return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  }

  if (plans.length <= 1) {
    return NextResponse.json(
      { error: 'Cannot delete the only plan in a trip.' },
      { status: 400 }
    );
  }

  await prisma.tripPlan.delete({ where: { id: planId } });
  return NextResponse.json({ ok: true });
}
