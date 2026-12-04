import React from 'react';
import { NextRequest, NextResponse } from 'next/server';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Link,
  renderToBuffer,
} from '@react-pdf/renderer';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import {
  formatDateRange,
  formatDayLabel,
  formatTimeFromDate,
} from '@/lib/utils';

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 42,
    paddingHorizontal: 36,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#0f172a',
    backgroundColor: '#ffffff',
  },
  headerBox: {
    backgroundColor: '#0f172a',
    color: '#ffffff',
    padding: 20,
    borderRadius: 8,
    marginBottom: 18,
  },
  agencySubtitle: {
    fontSize: 9,
    color: '#93c5fd',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 4,
    fontFamily: 'Helvetica-Bold',
  },
  tripTitle: {
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
    color: '#ffffff',
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  metaBadge: {
    backgroundColor: '#1e293b',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    fontSize: 9,
    color: '#e2e8f0',
  },
  tripNotes: {
    fontSize: 9,
    color: '#cbd5e1',
    marginTop: 8,
    lineHeight: 1.4,
  },
  daySection: {
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 6,
    overflow: 'hidden',
  },
  dayHeader: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayTitle: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  dayTheme: {
    fontSize: 10,
    color: '#475569',
  },
  dayNotes: {
    paddingHorizontal: 12,
    paddingTop: 6,
    fontSize: 9,
    color: '#64748b',
  },
  slotContainer: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  slotHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryBadge: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 3,
    backgroundColor: '#dbeafe',
    color: '#1e40af',
  },
  slotTitleText: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#334155',
    marginLeft: 6,
  },
  timeText: {
    fontSize: 9,
    color: '#64748b',
    fontFamily: 'Helvetica-Bold',
  },
  optionBox: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 5,
    padding: 8,
    marginTop: 4,
  },
  optionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  optionTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#0f172a',
  },
  statusBadgeFinalized: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    backgroundColor: '#dcfce7',
    color: '#166534',
    paddingVertical: 2,
    paddingHorizontal: 5,
    borderRadius: 3,
  },
  statusBadgeCandidate: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    backgroundColor: '#fef9c3',
    color: '#854d0e',
    paddingVertical: 2,
    paddingHorizontal: 5,
    borderRadius: 3,
  },
  optionDesc: {
    fontSize: 9,
    color: '#334155',
    lineHeight: 1.4,
    marginTop: 2,
  },
  bookingBox: {
    marginTop: 5,
    paddingTop: 5,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  bookingLabel: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#475569',
    marginBottom: 2,
  },
  bookingText: {
    fontSize: 9,
    color: '#0f172a',
  },
  attachmentText: {
    fontSize: 8,
    color: '#475569',
    marginTop: 2,
  },
  mapLink: {
    fontSize: 8,
    color: '#2563eb',
    textDecoration: 'underline',
    marginTop: 4,
  },
  emptyDayText: {
    padding: 12,
    fontSize: 9,
    color: '#94a3b8',
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 36,
    right: 36,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 8,
    color: '#94a3b8',
  },
});

function formatCategoryBadge(category: string, foodType: string | null): string {
  if (category === 'FOOD' && foodType) {
    return `FOOD • ${foodType}`;
  }
  return category;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ tripId: string; planId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { tripId, planId } = await params;
  const includeCandidates =
    req.nextUrl.searchParams.get('includeCandidates') === 'true';
  const subtitle =
    req.nextUrl.searchParams.get('subtitle')?.trim() ||
    'Travel Itinerary & Schedule';

  const plan = await prisma.tripPlan.findFirst({
    where: {
      id: planId,
      tripId,
      trip: {
        userId: user.id,
      },
    },
    include: {
      trip: true,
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

  if (!plan) {
    return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  }

  const { trip } = plan;
  const periodLabel = trip.isOpenPeriod
    ? `${trip.durationDays} Days (${trip.openPeriodLabel || 'Open Dates'})`
    : `${formatDateRange(trip.startDate, trip.endDate)} (${trip.durationDays} Days)`;

  const pdfDoc = (
    <Document
      title={`${trip.title} - ${plan.name}`}
      author={user.name || user.email}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.headerBox}>
          <Text style={styles.agencySubtitle}>{subtitle}</Text>
          <Text style={styles.tripTitle}>
            {trip.title} — {trip.destination}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaBadge}>Destination: {trip.destination}</Text>
            <Text style={styles.metaBadge}>Period: {periodLabel}</Text>
            <Text style={styles.metaBadge}>Plan Version: {plan.name}</Text>
            <Text style={styles.metaBadge}>
              Mode: {includeCandidates ? 'Finalized + Candidates' : 'Finalized Only'}
            </Text>
          </View>
          {trip.notes ? <Text style={styles.tripNotes}>{trip.notes}</Text> : null}
        </View>

        {plan.days.map((day) => {
          const dayLabel = formatDayLabel(day.dayNumber, trip);

          // Filter slots to those that have at least one visible option after status filtering
          const visibleSlots = day.slots
            .map((slot) => {
              const filteredOptions = slot.options.filter((opt) => {
                if (opt.status === 'FINALIZED') return true;
                if (includeCandidates && opt.status === 'CANDIDATE') return true;
                return false; // ARCHIVED options are always excluded from PDF export
              });
              return {
                ...slot,
                filteredOptions,
              };
            })
            .filter((s) => s.filteredOptions.length > 0);

          return (
            <View key={day.id} style={styles.daySection} wrap={false}>
              <View style={styles.dayHeader}>
                <Text style={styles.dayTitle}>{dayLabel}</Text>
                {day.title && day.title !== `Day ${day.dayNumber}` ? (
                  <Text style={styles.dayTheme}>{day.title}</Text>
                ) : null}
              </View>

              {day.notes ? (
                <Text style={styles.dayNotes}>Note: {day.notes}</Text>
              ) : null}

              {visibleSlots.length === 0 ? (
                <Text style={styles.emptyDayText}>
                  No {includeCandidates ? 'scheduled' : 'finalized'} items for this day.
                </Text>
              ) : (
                visibleSlots.map((slot) => {
                  const startStr = formatTimeFromDate(slot.startTime);
                  const endStr = formatTimeFromDate(slot.endTime);
                  const timeWindow =
                    startStr && endStr
                      ? `${startStr} - ${endStr}`
                      : startStr || endStr || '';

                  return (
                    <View key={slot.id} style={styles.slotContainer}>
                      <View style={styles.slotHeaderRow}>
                        <View style={styles.badgeGroup}>
                          <Text style={styles.categoryBadge}>
                            {formatCategoryBadge(slot.category, slot.foodType)}
                          </Text>
                          {slot.slotTitle ? (
                            <Text style={styles.slotTitleText}>
                              {slot.slotTitle}
                            </Text>
                          ) : null}
                        </View>
                        {timeWindow ? (
                          <Text style={styles.timeText}>{timeWindow}</Text>
                        ) : null}
                      </View>

                      {slot.filteredOptions.map((opt) => (
                        <View key={opt.id} style={styles.optionBox}>
                          <View style={styles.optionHeaderRow}>
                            <Text style={styles.optionTitle}>{opt.title}</Text>
                            <Text
                              style={
                                opt.status === 'FINALIZED'
                                  ? styles.statusBadgeFinalized
                                  : styles.statusBadgeCandidate
                              }
                            >
                              {opt.status === 'FINALIZED'
                                ? 'FINALIZED'
                                : 'CANDIDATE OPTION'}
                            </Text>
                          </View>

                          {opt.description ? (
                            <Text style={styles.optionDesc}>{opt.description}</Text>
                          ) : null}

                          {opt.googleMapsUrl ? (
                            <Link src={opt.googleMapsUrl} style={styles.mapLink}>
                              Open in Google Maps ({opt.googleMapsUrl})
                            </Link>
                          ) : null}

                          {opt.bookingText || opt.attachments.length > 0 ? (
                            <View style={styles.bookingBox}>
                              <Text style={styles.bookingLabel}>
                                Booking & Confirmation Details:
                              </Text>
                              {opt.bookingText ? (
                                <Text style={styles.bookingText}>
                                  {opt.bookingText}
                                </Text>
                              ) : null}
                              {opt.attachments.length > 0 ? (
                                <Text style={styles.attachmentText}>
                                  Attached Vouchers:{' '}
                                  {opt.attachments
                                    .map((a) => a.fileName)
                                    .join(', ')}
                                </Text>
                              ) : null}
                            </View>
                          ) : null}
                        </View>
                      ))}
                    </View>
                  );
                })
              )}
            </View>
          );
        })}

        <View style={styles.footer} fixed>
          <Text>
            {trip.destination} • {plan.name}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );

  try {
    const pdfBuffer = await renderToBuffer(pdfDoc);
    const safeFilename = `${trip.destination}-${plan.name}`
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-');

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFilename}-itinerary.pdf"`,
      },
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate PDF itinerary.' },
      { status: 500 }
    );
  }
}
