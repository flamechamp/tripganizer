'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  formatDateRange,
  formatDayLabel,
  formatShortDayDate,
  formatFileSize,
  sortDaySlots,
  validateDaySlotOrder,
} from '@/lib/utils';
import {
  TransportModeType,
  getTransportModeConfig,
} from '@/lib/transport';
import MobileCompanionView from './MobileCompanionView';
import TopNavBar, { TopNavUser } from './TopNavBar';
import {
  CreateSlotModal,
  OptionFormModal,
  TripPeriodModal,
  PlanVersionModal,
  ExportPdfModal,
  EditDayModal,
  EditSlotModal,
} from './WorkspaceModals';

export type SlotCategoryType =
  | 'TRANSPORT'
  | 'ACCOMMODATION'
  | 'FOOD'
  | 'ACTIVITIES';
export type FoodSubcategoryType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'OTHERS';
export type OptionStatusType = 'CANDIDATE' | 'FINALIZED' | 'ARCHIVED';

export interface AttachmentItem {
  id: string;
  optionId: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  fileSizeBytes: number;
}

export interface OptionItem {
  id: string;
  slotId: string;
  title: string;
  description: string | null;
  googleMapsUrl: string | null;
  bookingText: string | null;
  thumbnailUrl: string | null;
  placeAddress: string | null;
  placeMeta: string | null;
  transportMode?: TransportModeType | null;
  transportFrom?: string | null;
  transportTo?: string | null;
  transportNumber?: string | null;
  status: OptionStatusType;
  sortOrder: number;
  attachments: AttachmentItem[];
}

export interface SlotItem {
  id: string;
  planDayId: string;
  category: SlotCategoryType;
  foodType: FoodSubcategoryType | null;
  slotTitle: string | null;
  sortOrder: number;
  startTime: string;
  endTime: string;
  options: OptionItem[];
}

export interface DayItem {
  id: string;
  dayNumber: number;
  title: string | null;
  notes: string | null;
  slots: SlotItem[];
}

export interface PlanItem {
  id: string;
  name: string;
  description: string | null;
  isPrimary: boolean;
  days: DayItem[];
}

export interface TripWorkspaceData {
  id: string;
  title: string;
  destination: string;
  isOpenPeriod: boolean;
  startDate: string | null;
  endDate: string | null;
  durationDays: number;
  openPeriodLabel: string;
  notes: string | null;
  plans: PlanItem[];
}

interface Props {
  initialTrip: TripWorkspaceData;
  user?: TopNavUser;
}

const FOOD_SUBCATEGORIES: Array<{
  type: FoodSubcategoryType;
  label: string;
}> = [
  { type: 'BREAKFAST', label: 'Breakfast' },
  { type: 'LUNCH', label: 'Lunch' },
  { type: 'DINNER', label: 'Dinner' },
  { type: 'OTHERS', label: 'Snacks' },
];

const OPTION_IMAGES: Record<SlotCategoryType, string[]> = {
  TRANSPORT: [
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAkrSBgPnpuz2sjfaaKTFeNan1BWO6mtSp2LIAEVp2aqmn0oUVKWUrEHfQ8xWQTCYMMJi01d8PpQroUqegVKrZYNDM3M0uAP_6rpIbobv7RXg4x9de1PpXhzwAjHHYJDwQ406ALZdhZqk-zUGuTZos0sYsO3CSCUYgVG6HlWOrOl5sr32AIgiJ8M3WKbOhu6FZ8a2AnUhK_3XkJpQNcnJqc1-WI1qiKU5pduw4Ok_8',
  ],
  FOOD: [
    'https://lh3.googleusercontent.com/aida-public/AB6AXuC4tg3k0neJ8JZvLAXZOVZMpzzl7XcWT7yTJ4HgPNiJ94MkMoOmiiTPfl-XkweJucSNi1N_HbwNNF6QIOVlb6RZe1E4HTbjmARKCTnZshGdimY1BLXTPffoF1f5Z-wq-ouongnrOaeOQzTM1QQViFBrRO67KC5RninrHMqhZOqFhBssDXZj6nD2QFQ0OKJAR4I-BVLIqAirNxtjOfikYtBxAy_jCj9Aji43pIaWYL8',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBtOowx-EY_0QVVrJXQLCghemXdj28E8JPT8yAX0x9yIMb2qNpwoX8vb6qri1d58tnuaJbTr_4k-gUNRXQ83WX6s9C0Urqka9NYETHg4mQlGrFbwPsl6MDqg5zdKjlaF6KOjWwn0ZlJ8qZC_5RPRcPumt9hrKFGXMCu-eQkggmdLW8fO3RkWCHauwgN2QDZERUU7q7k2LgMXjOm87YAWYMblIHp9eMfK4BhVmNEdz4',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuC7uKkrgW0b-qZRktn90TSxk4kvZk3xGefHFk-XmEDn_F68nc3Ht6HyO_QBrxP3V9pLd1Y6IRPjjOc0ZjgN6OXi1Eb4oQhffUnuP9IvkpChlD6QKOoXtxu3RhkzCtnmmTSLDIr1mKyK7IONOfspMHhr5_k0nIIRPYO8dAxo_RmHzaH9FBxeupaRBVdXtUtAvjrdMdznnWK3vOiqCm518gF-yZFHhOhiN043gmytwcU',
  ],
  ACTIVITIES: [
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDqP0izKAVGQrVEtbNj2hawO-AGHvyZLCYJ15JCpc-A6jLhLSBQnLqE_PnCvjZp47DfFFi8ChDPqu0434bya2i4SQiwTgrvheo9G8NyU0lb8Qnazxr15sw2wjUsaoVm2g88udUyf2dN7suQlU9Z7WlJQoTtntMuh9JbrmRSnqPCUARVpLVSmi30ugCuUZUjkyYr0kSecFuw7St9jqjeoOLvm3pDz4UHWSsqkmKgeJ8',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAT9_Z7Ix1qcsMyBC999lIbJWvYGO9V7b70mrB2oWH-GB2Q4wueo4K5gjxZCXdMJT_GQHDQuv0AKjqUmiX8RhrJul1yJWJcH_NnE8tVAaFM1CwSulyJOg6NczzTta0w0F8nr5Fe1joyNCz9y_ptcSRBtPofWrWwsijOqZyJGrQt7JP8YQsHvzv1bYh7F3f_1WCDQbdbF7NybAQ62XOIDRuYf7m_B53pgXWaU0VkXhw',
  ],
  ACCOMMODATION: [
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDl0GtpPsUm5clN0AksoHm9tF1C_cMYTo2Rre2lRFvYuJmj2IY1IyAAUEyqN6QNycQakJCQZ_JX0-QWtYvIHqHnyxPSYCEGXHgY2ix0FT6e2XrPFjq3l3sviV2mVQO8uiNvkJxRjCrAVp1Hn2poJuPbicU0ZxPmE82zgdcJLVh8SdMRE--aS0pdohPZcrkHvLEV30FMA25Plrvl2mdVR_0qOTO1t1iEU-p7C7D4MIU',
  ],
};

function getOptionPhoto(category: SlotCategoryType, index: number): string {
  const list = OPTION_IMAGES[category] || OPTION_IMAGES.ACTIVITIES;
  return list[index % list.length];
}

export default function TripWorkspaceClient({ initialTrip, user }: Props) {
  const [trip, setTrip] = useState<TripWorkspaceData>(initialTrip);
  const [activePlanId, setActivePlanId] = useState<string>(
    initialTrip.plans[0]?.id || ''
  );
  // 'ALL' or day.id
  const [selectedDayId, setSelectedDayId] = useState<string>('ALL');
  // Category filter
  const [categoryFilter, setCategoryFilter] = useState<
    'ALL' | SlotCategoryType
  >('ALL');
  // Search filter inside workspace
  const [searchQuery, setSearchQuery] = useState('');
  // Mobile Companion View mode toggle (Screen 2)
  const [isMobileCompanion, setIsMobileCompanion] = useState(false);

  // Expanded archive drawers by slotId
  const [openArchiveSlotIds, setOpenArchiveSlotIds] = useState<
    Record<string, boolean>
  >({});

  // Local likes/votes counter per option for cheerful brainstorming
  const [votesByOptionId, setVotesByOptionId] = useState<
    Record<string, number>
  >({});

  // Loading & toast states
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Modals
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState<{
    mode: 'NEW' | 'DUPLICATE' | 'RENAME';
    sourcePlanId?: string;
    initialName?: string;
  } | null>(null);
  const [showPdfModal, setShowPdfModal] = useState(false);

  const [newSlotModal, setNewSlotModal] = useState<{
    planDayId: string;
    dayNumber: number;
    category: SlotCategoryType;
    foodType: FoodSubcategoryType | null;
  } | null>(null);

  const [optionModal, setOptionModal] = useState<{
    mode: 'CREATE' | 'EDIT';
    slotId: string;
    slotLabel: string;
    category: SlotCategoryType;
    asArchivedBackup?: boolean;
    option?: OptionItem;
  } | null>(null);

  const [editDayModal, setEditDayModal] = useState<DayItem | null>(null);
  const [editSlotModal, setEditSlotModal] = useState<SlotItem | null>(null);

  // Drag-and-drop state for chronological reordering within a day
  const [draggedSlot, setDraggedSlot] = useState<{
    dayId: string;
    slotId: string;
  } | null>(null);
  const [dragOverSlotId, setDragOverSlotId] = useState<string | null>(null);

  const activePlan =
    trip.plans.find((p) => p.id === activePlanId) || trip.plans[0];

  function showToast(msg: string) {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }

  function formatTimeString(val?: string | null): string {
    if (!val) return '';
    if (/^\d{2}:\d{2}/.test(val)) return val.slice(0, 5);
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      const h = String(d.getUTCHours()).padStart(2, '0');
      const m = String(d.getUTCMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }
    return '';
  }

  async function refreshTripData(preservePlanId?: string) {
    const res = await fetch(`/api/trips/${trip.id}`);
    if (!res.ok) return;
    const data = await res.json();
    if (data.trip) {
      const t = data.trip;
      const mapped: TripWorkspaceData = {
        id: t.id,
        title: t.title,
        destination: t.destination,
        isOpenPeriod: t.isOpenPeriod,
        startDate: t.startDate ? String(t.startDate).split('T')[0] : null,
        endDate: t.endDate ? String(t.endDate).split('T')[0] : null,
        durationDays: t.durationDays,
        openPeriodLabel: t.openPeriodLabel,
        notes: t.notes,
        plans: (t.plans || []).map((p: PlanItem) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          isPrimary: p.isPrimary,
          days: (p.days || []).map((d: DayItem) => ({
            id: d.id,
            dayNumber: d.dayNumber,
            title: d.title,
            notes: d.notes,
            slots: sortDaySlots(
              (d.slots || []).map((s: SlotItem) => ({
                id: s.id,
                planDayId: s.planDayId,
                category: s.category,
                foodType: s.foodType,
                slotTitle: s.slotTitle,
                sortOrder: s.sortOrder,
                startTime: formatTimeString(s.startTime),
                endTime: formatTimeString(s.endTime),
                options: (s.options || []).map((o: OptionItem) => ({
                  id: o.id,
                  slotId: o.slotId,
                  title: o.title,
                  description: o.description,
                  googleMapsUrl: o.googleMapsUrl,
                  bookingText: o.bookingText,
                  thumbnailUrl: o.thumbnailUrl || null,
                  placeAddress: o.placeAddress || null,
                  placeMeta: o.placeMeta || null,
                  transportMode: o.transportMode || null,
                  transportFrom: o.transportFrom || null,
                  transportTo: o.transportTo || null,
                  transportNumber: o.transportNumber || null,
                  status: o.status,
                  sortOrder: o.sortOrder,
                  attachments: o.attachments || [],
                })),
              }))
            ),
          })),
        })),
      };
      setTrip(mapped);
      if (preservePlanId) {
        setActivePlanId(preservePlanId);
      }
    }
  }

  // Finalize Option (Atomic Finalization)
  async function handleFinalizeOption(slotId: string, optionId: string) {
    setErrorBanner(null);
    setBusyMessage('Finalizing choice...');
    try {
      const res = await fetch(`/api/slots/${slotId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'finalizeOption',
          optionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to finalize option.');
        return;
      }
      await refreshTripData(activePlan.id);
      showToast('Option finalized! Sibling options moved to Backup Drawer.');
    } catch {
      setErrorBanner('Network error while finalizing option.');
    } finally {
      setBusyMessage(null);
    }
  }

  // Reopen Brainstorming
  async function handleReopenBrainstorming(slotId: string) {
    setErrorBanner(null);
    setBusyMessage('Reopening brainstorming...');
    try {
      const res = await fetch(`/api/slots/${slotId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'unfinalizeSlot',
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setErrorBanner(data.error || 'Failed to reopen brainstorming.');
        return;
      }
      await refreshTripData(activePlan.id);
      showToast('Slot reopened for brainstorming.');
    } catch {
      setErrorBanner('Network error.');
    } finally {
      setBusyMessage(null);
    }
  }

  // Delete Slot
  async function handleDeleteSlot(slotId: string) {
    if (!window.confirm('Delete this slot and all its brainstormed options?')) {
      return;
    }
    setBusyMessage('Deleting slot...');
    try {
      const res = await fetch(`/api/slots/${slotId}`, { method: 'DELETE' });
      if (res.ok) {
        await refreshTripData(activePlan.id);
        showToast('Slot deleted.');
      }
    } finally {
      setBusyMessage(null);
    }
  }

  function getProposedReorder(
    day: DayItem,
    sourceSlotId: string,
    targetSlotId: string
  ): {
    nextSlots: SlotItem[];
    validation: { valid: boolean; error?: string };
  } | null {
    if (sourceSlotId === targetSlotId) return null;
    const currentSlots = sortDaySlots(day.slots);
    const fromIdx = currentSlots.findIndex((s) => s.id === sourceSlotId);
    const toIdx = currentSlots.findIndex((s) => s.id === targetSlotId);
    if (fromIdx === -1 || toIdx === -1) return null;

    const nextSlots = [...currentSlots];
    const [moved] = nextSlots.splice(fromIdx, 1);
    nextSlots.splice(toIdx, 0, moved);

    const validation = validateDaySlotOrder(nextSlots, sourceSlotId);
    return { nextSlots, validation };
  }

  async function persistDaySlotOrder(
    day: DayItem,
    nextSlots: SlotItem[],
    movedSlotId: string
  ) {
    const updatedDaySlots = nextSlots.map((s, idx) => ({
      ...s,
      sortOrder: s.category === 'ACCOMMODATION' ? idx : (idx + 1) * 10,
    }));

    // Optimistically update local trip state
    setTrip((prev) => ({
      ...prev,
      plans: prev.plans.map((p) =>
        p.id === activePlan.id
          ? {
              ...p,
              days: p.days.map((d) =>
                d.id === day.id ? { ...d, slots: updatedDaySlots } : d
              ),
            }
          : p
      ),
    }));

    try {
      const res = await fetch(
        `/api/trips/${trip.id}/plans/${activePlan.id}/days`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'reorderDaySlots',
            dayId: day.id,
            orderedSlotIds: updatedDaySlots.map((s) => s.id),
            movedSlotId,
          }),
        }
      );
      if (!res.ok) {
        const data = await res.json();
        setErrorBanner(data.error || 'Could not reorder slots.');
        await refreshTripData(activePlan.id);
        return;
      }
      showToast('Day itinerary order updated!');
    } catch {
      setErrorBanner('Network error while saving slot order.');
      await refreshTripData(activePlan.id);
    }
  }

  async function handleReorderSlot(
    day: DayItem,
    sourceSlotId: string,
    targetSlotId: string
  ) {
    setErrorBanner(null);
    const proposal = getProposedReorder(day, sourceSlotId, targetSlotId);
    if (!proposal) return;
    if (!proposal.validation.valid) {
      setErrorBanner(proposal.validation.error || 'Invalid slot order.');
      showToast(proposal.validation.error || 'Invalid slot order.');
      return;
    }
    await persistDaySlotOrder(day, proposal.nextSlots, sourceSlotId);
  }

  async function handleMoveSlotStep(
    day: DayItem,
    slotId: string,
    direction: -1 | 1
  ) {
    setErrorBanner(null);
    const currentSlots = sortDaySlots(day.slots);
    const fromIdx = currentSlots.findIndex((s) => s.id === slotId);
    const toIdx = fromIdx + direction;
    if (fromIdx === -1 || toIdx < 0 || toIdx >= currentSlots.length) return;

    const targetSlot = currentSlots[toIdx];
    await handleReorderSlot(day, slotId, targetSlot.id);
  }

  // Move Slot (or its options) to another Day
  async function handleMoveSlotToDay(slotId: string, targetDayId: string) {
    if (!targetDayId) return;
    setErrorBanner(null);
    setBusyMessage('Moving item to selected day...');
    try {
      const res = await fetch(`/api/slots/${slotId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'moveToDay', targetDayId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Could not move item to another day.');
        return;
      }
      await refreshTripData(activePlan.id);
      showToast(
        data.targetDayNumber
          ? `Moved item to Day ${data.targetDayNumber}!`
          : 'Moved item to selected day!'
      );
    } catch {
      setErrorBanner('Network error while moving item to another day.');
    } finally {
      setBusyMessage(null);
    }
  }

  // Move an individual Option to another Day
  async function handleMoveOptionToDay(optionId: string, targetDayId: string) {
    if (!targetDayId) return;
    setErrorBanner(null);
    setBusyMessage('Moving option to selected day...');
    try {
      const res = await fetch(`/api/options/${optionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'moveToDay', targetDayId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Could not move option to another day.');
        return;
      }
      await refreshTripData(activePlan.id);
      showToast(
        data.targetDayNumber
          ? `Option moved to Day ${data.targetDayNumber}!`
          : 'Option moved to selected day!'
      );
    } catch {
      setErrorBanner('Network error while moving option to another day.');
    } finally {
      setBusyMessage(null);
    }
  }

  // Delete Option
  async function handleDeleteOption(optionId: string, title: string) {
    if (!window.confirm(`Delete option "${title}"?`)) {
      return;
    }
    setBusyMessage('Deleting option...');
    try {
      const res = await fetch(`/api/options/${optionId}`, { method: 'DELETE' });
      if (res.ok) {
        await refreshTripData(activePlan.id);
        showToast('Option deleted.');
      }
    } finally {
      setBusyMessage(null);
    }
  }

  // Upload Booking File Attachment
  async function handleUploadAttachment(optionId: string, file: File) {
    setErrorBanner(null);
    setBusyMessage(`Uploading ${file.name}...`);
    try {
      const formData = new FormData();
      formData.append('optionId', optionId);
      formData.append('file', file);

      const res = await fetch('/api/attachments', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Failed to upload file.');
        return;
      }
      await refreshTripData(activePlan.id);
      showToast(`Attached "${file.name}"`);
    } catch {
      setErrorBanner('Network error while uploading attachment.');
    } finally {
      setBusyMessage(null);
    }
  }

  // Delete Booking File Attachment
  async function handleDeleteAttachment(
    attachmentId: string,
    fileName: string
  ) {
    if (!window.confirm(`Remove attachment "${fileName}"?`)) return;
    setBusyMessage('Removing attachment...');
    try {
      const res = await fetch(`/api/attachments/${attachmentId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await refreshTripData(activePlan.id);
        showToast('Attachment removed.');
      }
    } finally {
      setBusyMessage(null);
    }
  }

  // Add a new Day to active Plan
  async function handleAddDay() {
    setBusyMessage('Adding day...');
    try {
      const res = await fetch(
        `/api/trips/${trip.id}/plans/${activePlan.id}/days`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        }
      );
      if (res.ok) {
        await refreshTripData(activePlan.id);
        showToast('Added new day to plan.');
      }
    } finally {
      setBusyMessage(null);
    }
  }

  // Delete Day
  async function handleDeleteDay(dayId: string, dayNum: number) {
    if (
      !window.confirm(
        `Delete Day ${dayNum} and all slots inside it? Subsequent days will be renumbered.`
      )
    ) {
      return;
    }
    setBusyMessage('Deleting day...');
    try {
      const res = await fetch(
        `/api/trips/${trip.id}/plans/${activePlan.id}/days?dayId=${dayId}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Could not delete day.');
        return;
      }
      if (selectedDayId === dayId) {
        setSelectedDayId('ALL');
      }
      await refreshTripData(activePlan.id);
      showToast(`Day ${dayNum} deleted.`);
    } finally {
      setBusyMessage(null);
    }
  }

  // Delete Plan version
  async function handleDeletePlan(planId: string, planName: string) {
    if (trip.plans.length <= 1) {
      setErrorBanner('A trip must have at least one plan version.');
      return;
    }
    if (
      !window.confirm(
        `Delete plan version "${planName}"? Other plan versions will not be affected.`
      )
    ) {
      return;
    }
    setBusyMessage('Deleting plan version...');
    try {
      const res = await fetch(`/api/trips/${trip.id}/plans/${planId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const remaining = trip.plans.filter((p) => p.id !== planId);
        await refreshTripData(remaining[0]?.id);
        showToast(`Deleted "${planName}".`);
      }
    } finally {
      setBusyMessage(null);
    }
  }

  const visibleDays =
    selectedDayId === 'ALL'
      ? activePlan?.days || []
      : (activePlan?.days || []).filter((d) => d.id === selectedDayId);

  const mobileSelectedDay =
    (activePlan?.days || []).find((d) => d.id === selectedDayId) ||
    activePlan?.days[0];

  if (isMobileCompanion && activePlan && mobileSelectedDay) {
    return (
      <>
        <MobileCompanionView
          trip={trip}
          activePlan={activePlan}
          selectedDay={mobileSelectedDay}
          onSelectDay={(dayId) => setSelectedDayId(dayId)}
          onSwitchPlan={(planId) => setActivePlanId(planId)}
          onFinalizeOption={handleFinalizeOption}
          onOpenNewSlot={(day, category) =>
            setNewSlotModal({
              planDayId: day.id,
              dayNumber: day.dayNumber,
              category,
              foodType: category === 'FOOD' ? 'LUNCH' : null,
            })
          }
          onExitMobileView={() => setIsMobileCompanion(false)}
        />
        {newSlotModal && (
          <CreateSlotModal
            modalData={newSlotModal}
            onClose={() => setNewSlotModal(null)}
            onCreated={async () => {
              setNewSlotModal(null);
              await refreshTripData(activePlan.id);
              showToast('Slot added to day!');
            }}
          />
        )}
      </>
    );
  }

  const dayDotColors = [
    'bg-badge-food-saffron',
    'bg-amber-sun',
    'bg-teal-marine',
    'bg-badge-activity-violet',
    'bg-badge-finalized-mint',
  ];

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Floating Toast & Busy Indicator */}
      {busyMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-text-espresso text-white px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2.5 text-xs font-bold">
          <span className="material-symbols-outlined text-[18px] animate-spin text-amber-sun">
            progress_activity
          </span>
          <span>{busyMessage}</span>
        </div>
      )}
      {toastMessage && !busyMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-badge-finalized-mint text-white px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold">
          <span className="material-symbols-outlined text-[18px]">
            check_circle
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Fixed Top Sunlit Navigation Header (Screen 1) */}
      <TopNavBar user={user} onOpenSettings={() => setShowPeriodModal(true)} />

      {/* Main Content */}
      <main className="w-full pt-16 bg-surface min-h-screen flex-1">
        <div className="flex flex-col w-full">
          {/* Top Trip Hero & Plan Version Switcher Section */}
          <div className="w-full bg-gradient-to-b from-canvas-cream to-surface border-b border-border-subtle">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 pb-4">
              {/* Breadcrumb */}
              <div className="flex flex-wrap items-center gap-1.5 text-on-surface-variant mb-3">
                <Link
                  href="/trips"
                  className="text-[13px] hover:text-primary-container transition-colors flex items-center gap-1 font-medium"
                >
                  <span className="material-symbols-outlined text-[16px] text-primary-container">
                    near_me
                  </span>
                  <span>My Trips</span>
                </Link>
                <span className="material-symbols-outlined text-[14px]">
                  chevron_right
                </span>
                <span className="text-[13px] text-on-surface font-semibold">
                  {trip.title}
                </span>
                <span className="ml-2 px-2.5 py-0.5 rounded-full bg-amber-warm-bg text-tertiary-container font-badge-label text-[11px] uppercase flex items-center gap-1 border border-border-warm font-bold">
                  <span>✨</span> Wanderlust Ready
                </span>
              </div>

              {/* Title + Date Pill + Plan Switcher */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="text-[28px] sm:text-[32px] leading-[38px] text-on-surface tracking-tight font-extrabold flex items-center gap-2">
                      {trip.title} <span className="text-2xl">🌸</span>
                    </h1>

                    {/* Clickable Period Badge (Convert Open Period <-> Fixed Dates) */}
                    <button
                      type="button"
                      onClick={() => setShowPeriodModal(true)}
                      title="Click to edit dates or convert Open Period to Fixed Calendar Dates"
                      className="flex items-center gap-1.5 px-3.5 py-1 bg-amber-warm-bg/80 hover:bg-amber-warm-bg border border-border-warm rounded-full text-on-surface shadow-2xs transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px] text-badge-food-saffron">
                        {trip.isOpenPeriod ? 'schedule' : 'wb_sunny'}
                      </span>
                      <span className="text-xs font-bold">
                        {trip.isOpenPeriod
                          ? `Open Period: ${trip.openPeriodLabel}`
                          : formatDateRange(trip.startDate, trip.endDate)}
                      </span>
                      <span className="font-mono-metric text-xs text-text-muted font-normal">
                        ({trip.durationDays}{' '}
                        {trip.durationDays === 1 ? 'Day' : 'Days'} of Joy)
                      </span>
                      <span className="w-2 h-2 rounded-full bg-amber-sun ml-0.5" />
                      <span className="material-symbols-outlined text-[14px] text-on-surface-variant ml-0.5">
                        edit
                      </span>
                    </button>
                  </div>

                  <p className="text-[13px] text-on-surface-variant flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px] text-badge-food-saffron">
                        location_on
                      </span>
                      {trip.destination}
                    </span>
                    {trip.notes && (
                      <>
                        <span className="w-1 h-1 rounded-full bg-outline-variant" />
                        <span>{trip.notes}</span>
                      </>
                    )}
                    <span className="w-1 h-1 rounded-full bg-outline-variant" />
                    <span className="text-badge-finalized-mint font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px]">
                        cloud_done
                      </span>
                      Autosaved &amp; in sync
                    </span>
                  </p>
                </div>

                {/* Right: Plan Version Pill Bar & Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center bg-canvas-peach p-1 rounded-full border border-border-warm/70 shadow-2xs overflow-x-auto">
                    {trip.plans.map((p) => {
                      const isActive = p.id === activePlan?.id;
                      return (
                        <div key={p.id} className="flex items-center">
                          <button
                            type="button"
                            onClick={() => {
                              setActivePlanId(p.id);
                              setSelectedDayId('ALL');
                            }}
                            className={`px-3.5 py-1.5 rounded-full text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                              isActive
                                ? 'bg-surface-card text-on-surface font-bold shadow-xs border border-border-warm'
                                : 'text-on-surface-variant hover:text-on-surface font-medium'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isActive
                                  ? 'bg-primary-container'
                                  : 'bg-outline-variant'
                              }`}
                            />
                            <span>{p.name}</span>
                            {isActive && (
                              <span className="bg-coral-subtle text-primary-container px-2 py-0.5 rounded-full text-[10px] font-mono-metric uppercase font-bold border border-primary-container/20">
                                Active ✨
                              </span>
                            )}
                          </button>
                          {isActive && (
                            <div className="flex items-center pr-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setShowPlanModal({
                                    mode: 'RENAME',
                                    sourcePlanId: p.id,
                                    initialName: p.name,
                                  })
                                }
                                title="Rename Plan"
                                className="p-1 rounded-full text-on-surface-variant hover:text-primary-container hover:bg-surface-card transition-colors cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[14px]">
                                  edit
                                </span>
                              </button>
                              {trip.plans.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeletePlan(p.id, p.name)}
                                  title="Delete Plan Version"
                                  className="p-1 rounded-full text-on-surface-variant hover:text-error hover:bg-surface-card transition-colors cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-[14px]">
                                    delete
                                  </span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() =>
                        setShowPlanModal({
                          mode: 'DUPLICATE',
                          sourcePlanId: activePlan.id,
                          initialName: `${activePlan.name} (Copy)`,
                        })
                      }
                      title="Duplicate Active Plan Version"
                      className="p-1.5 rounded-full text-on-surface-variant hover:text-primary-container hover:bg-surface-card transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[17px]">
                        content_copy
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setShowPlanModal({
                          mode: 'NEW',
                          initialName: `Plan ${trip.plans.length + 1}`,
                        })
                      }
                      title="Create New Plan Version"
                      className="p-1.5 rounded-full text-on-surface-variant hover:text-primary-container hover:bg-surface-card transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        add_circle
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPdfModal(true)}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-surface-card hover:bg-canvas-peach text-on-surface rounded-full text-[13px] font-semibold border border-border-subtle shadow-2xs transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px] text-primary-container">
                        picture_as_pdf
                      </span>
                      <span>Export PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsMobileCompanion(true)}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-surface-card hover:bg-canvas-peach text-on-surface rounded-full text-[13px] font-semibold border border-border-subtle shadow-2xs transition-colors cursor-pointer"
                      title="Open Mobile Travel Companion View"
                    >
                      <span className="material-symbols-outlined text-[18px] text-badge-food-saffron">
                        smartphone
                      </span>
                      <span className="hidden sm:inline">Companion</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowPeriodModal(true)}
                      className="p-2 bg-surface-card hover:bg-canvas-peach text-on-surface-variant hover:text-on-surface rounded-full border border-border-subtle shadow-2xs transition-colors cursor-pointer"
                      title="Trip Settings & Period Mode"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        tune
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sticky Horizontal Day Navigation & Category Filter Bar */}
          <div className="w-full bg-surface-card/85 backdrop-blur-md sticky top-16 z-30 border-b border-border-subtle/80 shadow-[0_2px_8px_rgba(255,90,54,0.04)]">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-2.5 min-w-max">
                {(activePlan?.days || []).map((day, idx) => {
                  const isSelected = selectedDayId === day.id;
                  const shortDate = formatShortDayDate(day.dayNumber, trip);
                  const dotColor = dayDotColors[idx % dayDotColors.length];

                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => setSelectedDayId(day.id)}
                      className={`flex flex-col items-start px-4 py-2 rounded-2xl transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-primary-container to-coral-hover text-on-primary shadow-md shadow-primary-container/20 ring-2 ring-primary-container/30'
                          : 'bg-surface-card text-on-surface hover:bg-canvas-peach border border-border-subtle hover:border-border-warm shadow-2xs'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {isSelected ? (
                          <span className="material-symbols-outlined text-[16px] text-amber-sun">
                            light_mode
                          </span>
                        ) : (
                          <span
                            className={`w-2 h-2 rounded-full ${dotColor}`}
                          />
                        )}
                        <span className="text-[16px] leading-none font-extrabold">
                          Day {day.dayNumber}
                        </span>
                        {idx === 0 && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono-metric font-bold ${
                              isSelected
                                ? 'bg-amber-sun text-on-surface'
                                : 'bg-amber-warm-bg text-amber-800'
                            }`}
                          >
                            START
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs mt-0.5 truncate max-w-[160px] ${
                          isSelected
                            ? 'text-white/90 font-medium'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {shortDate ? `${shortDate} • ` : ''}
                        {day.title && day.title !== `Day ${day.dayNumber}`
                          ? day.title
                          : `${day.slots.length} slots`}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleAddDay}
                  className="h-14 px-4 rounded-2xl bg-canvas-peach text-primary-container hover:bg-coral-subtle border border-dashed border-border-warm shadow-2xs transition-all flex items-center gap-1.5 font-bold cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    add_circle
                  </span>
                  <span className="text-[13px]">Add Day</span>
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedDayId('ALL')}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    selectedDayId === 'ALL'
                      ? 'bg-primary-container text-white border-primary-container shadow-xs'
                      : 'bg-canvas-peach hover:bg-coral-subtle text-primary-container border-border-warm'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    view_timeline
                  </span>
                  <span>All Days View ({activePlan?.days.length || 0})</span>
                </button>

                {/* Category Filter Pills */}
                <div className="hidden xl:flex items-center bg-canvas-peach p-1 rounded-full border border-border-warm">
                  {(
                    [
                      { id: 'ALL', label: 'All', icon: 'layers' },
                      {
                        id: 'TRANSPORT',
                        label: 'Transit',
                        icon: 'directions_transit',
                      },
                      { id: 'ACCOMMODATION', label: 'Stay', icon: 'hotel' },
                      { id: 'FOOD', label: 'Food', icon: 'ramen_dining' },
                      {
                        id: 'ACTIVITIES',
                        label: 'Activity',
                        icon: 'attractions',
                      },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      title={`Filter by ${cat.label}`}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        categoryFilter === cat.id
                          ? 'bg-surface-card text-primary-container shadow-2xs'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {cat.icon}
                      </span>
                      <span>{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Error Banner */}
          {errorBanner && (
            <div className="max-w-7xl w-full mx-auto px-4 sm:px-8 mt-4">
              <div className="p-3.5 rounded-2xl bg-error-container border border-error/30 flex items-center justify-between text-on-error-container text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-error">
                    error
                  </span>
                  <span>{errorBanner}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorBanner(null)}
                  className="p-1 rounded-full hover:bg-white/50 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    close
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Main Days Timeline Container */}
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-12">
            {visibleDays.map((day) => {
              const fullDayLabel = formatDayLabel(day.dayNumber, trip);
              const sortedSlots = sortDaySlots(day.slots);
              const filteredSlots = sortedSlots.filter((s) => {
                if (
                  categoryFilter !== 'ALL' &&
                  s.category !== categoryFilter
                ) {
                  return false;
                }
                if (searchQuery.trim()) {
                  const q = searchQuery.toLowerCase().trim();
                  const slotMatch =
                    (s.slotTitle || '').toLowerCase().includes(q) ||
                    s.category.toLowerCase().includes(q) ||
                    s.options.some(
                      (o) =>
                        o.title.toLowerCase().includes(q) ||
                        (o.description || '').toLowerCase().includes(q) ||
                        (o.bookingText || '').toLowerCase().includes(q)
                    );
                  return slotMatch;
                }
                return true;
              });

              const totalArchivedInDay = day.slots.reduce(
                (acc, s) =>
                  acc +
                  s.options.filter((o) => o.status === 'ARCHIVED').length,
                0
              );

              return (
                <section key={day.id} id={`day-${day.dayNumber}`}>
                  {/* Sunlit Day Banner Header */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 bg-gradient-to-r from-canvas-cream via-surface-card to-canvas-peach p-6 rounded-3xl border border-border-warm/70 shadow-xs">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="px-3 py-0.5 rounded-full bg-primary-container text-on-primary font-badge-label text-[11px] uppercase font-bold shadow-2xs">
                          Day {day.dayNumber}
                        </span>
                        <span className="text-[13px] text-on-surface font-semibold">
                          {fullDayLabel}
                        </span>
                        <div className="flex items-center gap-1 px-3 py-0.5 rounded-full bg-amber-warm-bg text-tertiary-container text-xs font-bold border border-border-warm">
                          <span className="material-symbols-outlined text-[15px] text-amber-sun">
                            wb_sunny
                          </span>
                          <span>Sunlit &amp; Clear</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditDayModal(day)}
                          className="p-1 rounded-full text-on-surface-variant hover:text-primary-container hover:bg-white transition-colors cursor-pointer"
                          title="Edit Day Title & Notes"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            edit
                          </span>
                        </button>
                        {(activePlan?.days.length || 0) > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteDay(day.id, day.dayNumber)
                            }
                            className="p-1 rounded-full text-on-surface-variant hover:text-error hover:bg-white transition-colors cursor-pointer"
                            title="Delete Day"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              delete
                            </span>
                          </button>
                        )}
                      </div>

                      <h2 className="text-[24px] sm:text-[28px] leading-[34px] text-on-surface tracking-tight mt-1 font-extrabold">
                        {day.title && day.title !== `Day ${day.dayNumber}`
                          ? `${day.title} 🏮`
                          : `Day ${day.dayNumber} — ${trip.destination} Exploration 🏮`}
                      </h2>
                      {day.notes && (
                        <p className="text-[13px] text-text-muted">
                          {day.notes}
                        </p>
                      )}
                    </div>

                    {/* Quick Add Slot Pill Bar */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-badge-label text-[11px] uppercase text-badge-food-saffron font-bold mr-1 flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[14px]">
                          bolt
                        </span>
                        Quick Add:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setNewSlotModal({
                            planDayId: day.id,
                            dayNumber: day.dayNumber,
                            category: 'TRANSPORT',
                            foodType: null,
                          })
                        }
                        className="px-3 py-1.5 rounded-full bg-badge-transport-bg hover:bg-badge-transport-border text-badge-transport-sky border border-badge-transport-border text-[13px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          directions_transit
                        </span>
                        <span>+ Transport</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setNewSlotModal({
                            planDayId: day.id,
                            dayNumber: day.dayNumber,
                            category: 'ACCOMMODATION',
                            foodType: null,
                          })
                        }
                        className="px-3 py-1.5 rounded-full bg-badge-activity-bg hover:bg-badge-activity-border text-badge-activity-violet border border-badge-activity-border text-[13px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          hotel
                        </span>
                        <span>+ Stay</span>
                      </button>

                      {FOOD_SUBCATEGORIES.map((f) => (
                        <button
                          key={f.type}
                          type="button"
                          onClick={() =>
                            setNewSlotModal({
                              planDayId: day.id,
                              dayNumber: day.dayNumber,
                              category: 'FOOD',
                              foodType: f.type,
                            })
                          }
                          className="px-3 py-1.5 rounded-full bg-badge-food-bg hover:bg-badge-food-border text-badge-food-saffron border border-badge-food-border text-[13px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            ramen_dining
                          </span>
                          <span>+ {f.label}</span>
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          setNewSlotModal({
                            planDayId: day.id,
                            dayNumber: day.dayNumber,
                            category: 'ACTIVITIES',
                            foodType: null,
                          })
                        }
                        className="px-3 py-1.5 rounded-full bg-teal-marine-bg hover:bg-teal-marine-border text-secondary border border-teal-marine-border text-[13px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          attractions
                        </span>
                        <span>+ Activity</span>
                      </button>
                    </div>
                  </div>

                  {/* Vertical Timeline Stream */}
                  <div className="relative pl-6 md:pl-10">
                    <div className="absolute left-3 md:left-5 top-4 bottom-8 w-1 bg-gradient-to-b from-badge-transport-sky via-badge-food-saffron to-teal-marine rounded-full opacity-40" />

                    {filteredSlots.length === 0 ? (
                      <div className="relative mb-6">
                        <div className="absolute -left-6 md:-left-10 top-5 w-7 h-7 rounded-full bg-amber-warm-bg border-2 border-amber-sun flex items-center justify-center shadow-2xs">
                          <span className="material-symbols-outlined text-[14px] text-badge-food-saffron">
                            add
                          </span>
                        </div>
                        <div className="bg-surface-card/90 border border-dashed border-border-warm rounded-3xl p-6 max-w-4xl shadow-2xs">
                          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                            <div className="flex items-center gap-3">
                              <span className="px-3 py-1 rounded-full bg-amber-warm-bg text-badge-food-saffron border border-border-warm font-badge-label text-[11px] uppercase font-bold">
                                DAY {day.dayNumber} • SCAFFOLDING PLACEHOLDER
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setNewSlotModal({
                                  planDayId: day.id,
                                  dayNumber: day.dayNumber,
                                  category: 'FOOD',
                                  foodType: 'LUNCH',
                                })
                              }
                              className="px-4 py-1.5 bg-primary-container text-on-primary rounded-full text-xs font-bold hover:bg-coral-hover transition-all flex items-center gap-1 shadow-xs cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                add_circle
                              </span>
                              <span>Start Brainstorming Here</span>
                            </button>
                          </div>
                          <p className="text-[13px] text-text-muted">
                            No confirmed candidates in this view yet. Use the
                            Quick Add buttons above to brainstorm Transport,
                            Stay, Food, or Activities.
                          </p>
                        </div>
                      </div>
                    ) : (
                      filteredSlots.map((slot) => {
                        const finalizedOption = slot.options.find(
                          (o) => o.status === 'FINALIZED'
                        );
                        const archivedOptions = slot.options.filter(
                          (o) => o.status === 'ARCHIVED'
                        );
                        const candidateOptions = slot.options.filter(
                          (o) => o.status === 'CANDIDATE'
                        );
                        const isArchiveOpen = Boolean(
                          openArchiveSlotIds[slot.id]
                        );

                        const isPinnedStay = slot.category === 'ACCOMMODATION';
                        const isReorderEnabled =
                          !isPinnedStay &&
                          categoryFilter === 'ALL' &&
                          !searchQuery.trim();

                        const slotIndexInDay = sortedSlots.findIndex(
                          (s) => s.id === slot.id
                        );
                        const canMoveUp =
                          isReorderEnabled &&
                          slotIndexInDay > 0 &&
                          Boolean(
                            getProposedReorder(
                              day,
                              slot.id,
                              sortedSlots[slotIndexInDay - 1].id
                            )?.validation.valid
                          );
                        const canMoveDown =
                          isReorderEnabled &&
                          slotIndexInDay < sortedSlots.length - 1 &&
                          Boolean(
                            getProposedReorder(
                              day,
                              slot.id,
                              sortedSlots[slotIndexInDay + 1].id
                            )?.validation.valid
                          );

                        const isBeingDragged =
                          draggedSlot?.dayId === day.id &&
                          draggedSlot?.slotId === slot.id;
                        const isDragTarget =
                          draggedSlot?.dayId === day.id &&
                          dragOverSlotId === slot.id &&
                          draggedSlot.slotId !== slot.id;
                        const dropPreview =
                          isDragTarget && draggedSlot
                            ? getProposedReorder(
                                day,
                                draggedSlot.slotId,
                                slot.id
                              )
                            : null;

                        const primaryTransportMode =
                          slot.category === 'TRANSPORT'
                            ? finalizedOption?.transportMode ||
                              candidateOptions[0]?.transportMode ||
                              null
                            : null;
                        const nodeStyle =
                          slot.category === 'TRANSPORT'
                            ? {
                                bg: 'bg-badge-transport-bg border-badge-transport-sky text-badge-transport-sky',
                                icon: primaryTransportMode
                                  ? getTransportModeConfig(primaryTransportMode)
                                      .icon
                                  : 'train',
                              }
                            : slot.category === 'FOOD'
                            ? {
                                bg: 'bg-amber-warm-bg border-badge-food-saffron text-badge-food-saffron',
                                icon: 'restaurant',
                              }
                            : slot.category === 'ACCOMMODATION'
                            ? {
                                bg: 'bg-badge-activity-bg border-badge-activity-violet text-badge-activity-violet',
                                icon: 'hotel',
                              }
                            : {
                                bg: 'bg-teal-marine-bg border-secondary text-secondary',
                                icon: 'flare',
                              };

                        return (
                          <div
                            key={slot.id}
                            draggable={isReorderEnabled}
                            onDragStart={(e) => {
                              if (!isReorderEnabled) {
                                e.preventDefault();
                                return;
                              }
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', slot.id);
                              setDraggedSlot({
                                dayId: day.id,
                                slotId: slot.id,
                              });
                            }}
                            onDragOver={(e) => {
                              if (
                                !draggedSlot ||
                                draggedSlot.dayId !== day.id ||
                                draggedSlot.slotId === slot.id
                              ) {
                                return;
                              }
                              e.preventDefault();
                              e.dataTransfer.dropEffect = 'move';
                              if (dragOverSlotId !== slot.id) {
                                setDragOverSlotId(slot.id);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverSlotId === slot.id) {
                                setDragOverSlotId(null);
                              }
                            }}
                            onDrop={async (e) => {
                              e.preventDefault();
                              setDragOverSlotId(null);
                              if (
                                !draggedSlot ||
                                draggedSlot.dayId !== day.id ||
                                draggedSlot.slotId === slot.id
                              ) {
                                setDraggedSlot(null);
                                return;
                              }
                              const srcId = draggedSlot.slotId;
                              setDraggedSlot(null);
                              await handleReorderSlot(day, srcId, slot.id);
                            }}
                            onDragEnd={() => {
                              setDraggedSlot(null);
                              setDragOverSlotId(null);
                            }}
                            className={`relative mb-10 transition-all ${
                              isBeingDragged ? 'opacity-50 scale-[0.99]' : ''
                            } ${
                              isDragTarget
                                ? dropPreview?.validation.valid
                                  ? 'ring-2 ring-primary-container rounded-3xl'
                                  : 'ring-2 ring-error rounded-3xl'
                                : ''
                            }`}
                          >
                            {/* Live Drop Validation Banner */}
                            {isDragTarget && dropPreview && (
                              <div
                                className={`mb-2 px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs ${
                                  dropPreview.validation.valid
                                    ? 'bg-badge-finalized-bg text-badge-finalized-mint border border-badge-finalized-border'
                                    : 'bg-error-container text-on-error-container border border-error/40'
                                }`}
                              >
                                <span className="material-symbols-outlined text-[16px]">
                                  {dropPreview.validation.valid
                                    ? 'swap_vert'
                                    : 'block'}
                                </span>
                                <span>
                                  {dropPreview.validation.valid
                                    ? `Drop here to place chronologically (${
                                        slot.slotTitle || slot.category
                                      })`
                                    : dropPreview.validation.error}
                                </span>
                              </div>
                            )}

                            {/* Left Timeline Node Icon */}
                            <div
                              className={`absolute -left-6 md:-left-10 top-5 w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-2xs ${nodeStyle.bg}`}
                            >
                              <span className="material-symbols-outlined text-[14px]">
                                {nodeStyle.icon}
                              </span>
                            </div>

                            {finalizedOption ? (
                              /* ====================================================
                               * FINALIZED SLOT CARD (Screen 1)
                               * ==================================================== */
                              <div className="bg-surface-card rounded-3xl border border-border-subtle shadow-xs hover:shadow-md transition-shadow p-6 max-w-5xl">
                                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                  <div className="flex flex-wrap items-center gap-2.5">
                                    {isPinnedStay ? (
                                      <span className="px-2.5 py-1 rounded-full bg-badge-activity-bg text-badge-activity-violet border border-badge-activity-border font-badge-label text-[10px] uppercase font-extrabold flex items-center gap-1">
                                        <span className="material-symbols-outlined text-[13px]">
                                          keep
                                        </span>
                                        Pinned at Top
                                      </span>
                                    ) : (
                                      isReorderEnabled && (
                                        <div className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-canvas-peach border border-border-warm text-text-muted">
                                          <span
                                            className="material-symbols-outlined text-[16px] cursor-grab active:cursor-grabbing text-primary-container"
                                            title="Drag slot card to reorder chronologically"
                                          >
                                            drag_indicator
                                          </span>
                                          <button
                                            type="button"
                                            disabled={!canMoveUp}
                                            onClick={() =>
                                              handleMoveSlotStep(
                                                day,
                                                slot.id,
                                                -1
                                              )
                                            }
                                            title="Move slot earlier in day"
                                            className="p-0.5 rounded hover:bg-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                          >
                                            <span className="material-symbols-outlined text-[14px]">
                                              arrow_upward
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            disabled={!canMoveDown}
                                            onClick={() =>
                                              handleMoveSlotStep(
                                                day,
                                                slot.id,
                                                1
                                              )
                                            }
                                            title="Move slot later in day"
                                            className="p-0.5 rounded hover:bg-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                          >
                                            <span className="material-symbols-outlined text-[14px]">
                                              arrow_downward
                                            </span>
                                          </button>
                                        </div>
                                      )
                                    )}

                                    <span
                                      className={`px-3 py-1 rounded-full font-badge-label text-[11px] uppercase font-bold border ${
                                        slot.category === 'TRANSPORT'
                                          ? 'bg-badge-transport-bg text-badge-transport-sky border-badge-transport-border'
                                          : slot.category === 'FOOD'
                                          ? 'bg-badge-food-bg text-badge-food-saffron border-badge-food-border'
                                          : slot.category === 'ACCOMMODATION'
                                          ? 'bg-badge-activity-bg text-badge-activity-violet border-badge-activity-border'
                                          : 'bg-teal-marine-bg text-secondary border-teal-marine-border'
                                      }`}
                                    >
                                      {slot.category}
                                      {slot.foodType
                                        ? ` • ${slot.foodType}`
                                        : ''}{' '}
                                      • FINALIZED
                                    </span>

                                    {(slot.startTime || slot.endTime) && (
                                      <span className="font-mono-metric text-[13px] text-on-surface font-bold flex items-center gap-1">
                                        <span className="material-symbols-outlined text-[16px] text-badge-transport-sky">
                                          schedule
                                        </span>
                                        {slot.startTime && slot.endTime
                                          ? `${slot.startTime} – ${slot.endTime}`
                                          : slot.startTime || slot.endTime}
                                      </span>
                                    )}

                                    {slot.slotTitle && (
                                      <span className="text-[13px] text-text-muted font-medium">
                                        {slot.slotTitle}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="px-2.5 py-0.5 rounded-full bg-badge-finalized-bg border border-badge-finalized-border text-badge-finalized-mint text-xs font-bold flex items-center gap-1">
                                      <span className="material-symbols-outlined text-[14px]">
                                        check_circle
                                      </span>
                                      Decided
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleReopenBrainstorming(slot.id)
                                      }
                                      className="px-3 py-1 rounded-full bg-canvas-peach hover:bg-amber-warm-bg text-text-espresso border border-border-warm text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                      title="Reopen Brainstorming"
                                    >
                                      <span className="material-symbols-outlined text-[14px] text-primary-container">
                                        restart_alt
                                      </span>
                                      <span>Reopen</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOptionModal({
                                          mode: 'CREATE',
                                          slotId: slot.id,
                                          slotLabel:
                                            slot.slotTitle || slot.category,
                                          category: slot.category,
                                          asArchivedBackup: true,
                                        })
                                      }
                                      className="px-3 py-1 rounded-full bg-surface-container-low hover:bg-canvas-peach text-text-espresso text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                    >
                                      <span className="material-symbols-outlined text-[14px]">
                                        add
                                      </span>
                                      <span>+ Backup</span>
                                    </button>

                                    {(activePlan?.days.length || 0) > 1 && (
                                      <div className="relative inline-flex items-center">
                                        <span className="material-symbols-outlined text-[14px] text-primary-container absolute left-2.5 pointer-events-none">
                                          drive_file_move
                                        </span>
                                        <select
                                          aria-label="Move item to another day"
                                          value=""
                                          onChange={(e) => {
                                            if (e.target.value) {
                                              handleMoveSlotToDay(
                                                slot.id,
                                                e.target.value
                                              );
                                            }
                                          }}
                                          className="pl-7 pr-6 py-1 rounded-full bg-surface-container-low hover:bg-canvas-peach text-text-espresso border border-border-warm text-xs font-bold appearance-none cursor-pointer transition-colors"
                                          title="Move this item to another day"
                                        >
                                          <option value="" disabled>
                                            Move to Day...
                                          </option>
                                          {activePlan.days
                                            .filter((d) => d.id !== day.id)
                                            .map((d) => (
                                              <option key={d.id} value={d.id}>
                                                Day {d.dayNumber}
                                                {d.title ? ` — ${d.title}` : ''}
                                              </option>
                                            ))}
                                        </select>
                                        <span className="material-symbols-outlined text-[14px] text-text-muted absolute right-1.5 pointer-events-none">
                                          expand_more
                                        </span>
                                      </div>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOptionModal({
                                          mode: 'EDIT',
                                          slotId: slot.id,
                                          slotLabel:
                                            slot.slotTitle || slot.category,
                                          category: slot.category,
                                          option: finalizedOption,
                                        })
                                      }
                                      className="p-1.5 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-canvas-peach cursor-pointer"
                                      title="Edit Finalized Option"
                                    >
                                      <span className="material-symbols-outlined text-[17px]">
                                        edit
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setEditSlotModal(slot)}
                                      className="p-1.5 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-canvas-peach cursor-pointer"
                                      title="Edit Slot Time / Label"
                                    >
                                      <span className="material-symbols-outlined text-[17px]">
                                        schedule
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSlot(slot.id)}
                                      className="p-1.5 rounded-full text-on-surface-variant hover:text-error hover:bg-error-container/40 cursor-pointer"
                                      title="Delete Slot"
                                    >
                                      <span className="material-symbols-outlined text-[17px]">
                                        delete
                                      </span>
                                    </button>
                                  </div>
                                </div>

                                <div className="flex flex-col md:flex-row gap-6 items-start">
                                  <div className="w-full md:w-48 h-32 rounded-2xl overflow-hidden shrink-0 bg-canvas-peach shadow-inner ring-1 ring-border-warm/50">
                                    <img
                                      src={
                                        finalizedOption.thumbnailUrl ||
                                        getOptionPhoto(slot.category, 0)
                                      }
                                      alt={finalizedOption.title}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <h3 className="text-[20px] leading-[28px] text-on-surface font-bold">
                                      {finalizedOption.title}
                                    </h3>
                                    {slot.category === 'TRANSPORT' &&
                                      (finalizedOption.transportMode ||
                                        finalizedOption.transportFrom ||
                                        finalizedOption.transportTo ||
                                        finalizedOption.transportNumber) && (
                                        <div className="flex flex-wrap items-center gap-2 mt-2">
                                          {finalizedOption.transportMode && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-badge-transport-bg border border-badge-transport-border text-badge-transport-sky font-badge-label text-[11px] font-bold uppercase">
                                              <span className="material-symbols-outlined text-[14px]">
                                                {
                                                  getTransportModeConfig(
                                                    finalizedOption.transportMode
                                                  ).icon
                                                }
                                              </span>
                                              {
                                                getTransportModeConfig(
                                                  finalizedOption.transportMode
                                                ).label
                                              }
                                            </span>
                                          )}
                                          {(finalizedOption.transportFrom ||
                                            finalizedOption.transportTo) && (
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-canvas-peach border border-border-warm text-text-espresso text-xs font-bold">
                                              <span>
                                                {finalizedOption.transportFrom ||
                                                  'Origin'}
                                              </span>
                                              <span className="material-symbols-outlined text-[14px] text-primary-container">
                                                arrow_forward
                                              </span>
                                              <span>
                                                {finalizedOption.transportTo ||
                                                  'Destination'}
                                              </span>
                                            </span>
                                          )}
                                          {finalizedOption.transportNumber && (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-warm-bg border border-border-warm text-amber-900 font-mono-metric text-xs font-bold">
                                              <span className="material-symbols-outlined text-[14px]">
                                                confirmation_number
                                              </span>
                                              {finalizedOption.transportMode ===
                                              'FLIGHT'
                                                ? `Flight ${finalizedOption.transportNumber}`
                                                : `Train ${finalizedOption.transportNumber}`}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    {finalizedOption.placeMeta && (
                                      <p className="text-xs font-bold text-badge-food-saffron mt-0.5">
                                        {finalizedOption.placeMeta}
                                      </p>
                                    )}
                                    {finalizedOption.placeAddress && (
                                      <p className="text-xs text-text-muted mt-0.5 flex items-center gap-1">
                                        <span className="material-symbols-outlined text-[14px] text-primary-container shrink-0">
                                          location_on
                                        </span>
                                        <span className="truncate">
                                          {finalizedOption.placeAddress}
                                        </span>
                                      </p>
                                    )}
                                    {finalizedOption.description && (
                                      <p className="text-[13px] text-on-surface-variant mt-1.5 whitespace-pre-line">
                                        {finalizedOption.description}
                                      </p>
                                    )}

                                    <div className="flex flex-wrap items-center gap-2.5 mt-4">
                                      {finalizedOption.bookingText && (
                                        <div className="px-3 py-1.5 rounded-xl bg-canvas-peach border border-border-warm flex items-center gap-2">
                                          <span className="material-symbols-outlined text-[16px] text-badge-food-saffron">
                                            confirmation_number
                                          </span>
                                          <span className="font-mono-metric text-[13px] text-on-surface font-bold">
                                            {finalizedOption.bookingText}
                                          </span>
                                        </div>
                                      )}

                                      {finalizedOption.googleMapsUrl && (
                                        <a
                                          href={finalizedOption.googleMapsUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="px-3.5 py-1.5 rounded-full bg-canvas-peach hover:bg-border-warm text-on-surface text-xs font-semibold flex items-center gap-1.5 transition-colors border border-border-warm/70"
                                        >
                                          <span className="material-symbols-outlined text-[16px] text-primary-container">
                                            pin_drop
                                          </span>
                                          <span>Open in Google Maps</span>
                                          <span className="material-symbols-outlined text-[14px]">
                                            open_in_new
                                          </span>
                                        </a>
                                      )}

                                      {/* Attached Vouchers */}
                                      {finalizedOption.attachments.map((att) => (
                                        <div
                                          key={att.id}
                                          className="px-3 py-1.5 rounded-xl bg-canvas-peach border border-border-warm flex items-center gap-2"
                                        >
                                          <span className="material-symbols-outlined text-[17px] text-badge-food-saffron">
                                            attachment
                                          </span>
                                          <a
                                            href={`/api/attachments/${att.id}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="font-mono-metric text-xs text-on-surface font-semibold hover:text-primary-container hover:underline truncate max-w-[180px]"
                                          >
                                            {att.fileName}
                                          </a>
                                          <span className="text-[11px] text-text-muted">
                                            ({formatFileSize(att.fileSizeBytes)})
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleDeleteAttachment(
                                                att.id,
                                                att.fileName
                                              )
                                            }
                                            className="text-text-muted hover:text-error ml-0.5 cursor-pointer"
                                            title="Remove attachment"
                                          >
                                            <span className="material-symbols-outlined text-[14px]">
                                              close
                                            </span>
                                          </button>
                                        </div>
                                      ))}

                                      {slot.category !== 'FOOD' &&
                                        slot.category !== 'ACCOMMODATION' && (
                                          <label className="px-3 py-1.5 rounded-full bg-surface-container-low hover:bg-canvas-peach text-on-surface-variant hover:text-on-surface text-xs font-semibold flex items-center gap-1 border border-border-subtle transition-colors cursor-pointer">
                                            <span className="material-symbols-outlined text-[15px]">
                                              attach_file
                                            </span>
                                            <span>Attach Voucher</span>
                                            <input
                                              type="file"
                                              accept=".pdf,.png,.jpg,.jpeg,.webp"
                                              className="hidden"
                                              onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) {
                                                  handleUploadAttachment(
                                                    finalizedOption.id,
                                                    f
                                                  );
                                                  e.target.value = '';
                                                }
                                              }}
                                            />
                                          </label>
                                        )}
                                    </div>
                                  </div>
                                </div>

                                {/* Footer: Archived Alternates / Backup Drawer */}
                                <div className="mt-4 pt-3 flex flex-col border-t border-border-subtle/80">
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-on-surface-variant">
                                    <div className="flex items-center gap-2 text-xs">
                                      <span className="material-symbols-outlined text-[16px] text-amber-sun">
                                        verified
                                      </span>
                                      <span className="font-medium">
                                        Locked in active plan • Included in PDF
                                        &amp; Mobile Companion
                                      </span>
                                    </div>

                                    {archivedOptions.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setOpenArchiveSlotIds((prev) => ({
                                            ...prev,
                                            [slot.id]: !prev[slot.id],
                                          }))
                                        }
                                        className="text-primary-container hover:text-coral-hover text-xs font-bold flex items-center gap-1 cursor-pointer"
                                      >
                                        <span>
                                          View {archivedOptions.length} archived
                                          alternate
                                          {archivedOptions.length === 1
                                            ? ''
                                            : 's'}{' '}
                                          ({archivedOptions[0]?.title})
                                        </span>
                                        <span className="material-symbols-outlined text-[16px]">
                                          {isArchiveOpen
                                            ? 'expand_less'
                                            : 'expand_more'}
                                        </span>
                                      </button>
                                    )}
                                  </div>

                                  {isArchiveOpen && archivedOptions.length > 0 && (
                                    <div className="mt-3 p-4 rounded-2xl bg-canvas-peach/70 border border-border-warm space-y-3">
                                      <div className="flex items-center justify-between">
                                        <span className="font-badge-label text-[11px] uppercase text-tertiary-container font-bold flex items-center gap-1.5">
                                          <span className="material-symbols-outlined text-[16px]">
                                            inventory_2
                                          </span>
                                          Archived Backup Options (Ready to
                                          Instant-Swap)
                                        </span>
                                        <span className="text-[11px] text-text-muted">
                                          Excluded from default PDF export
                                        </span>
                                      </div>

                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {archivedOptions.map((archOpt, aIdx) => (
                                          <div
                                            key={archOpt.id}
                                            className="bg-surface-card rounded-2xl p-4 border border-border-warm/80 flex flex-col justify-between gap-3 shadow-2xs"
                                          >
                                            <div className="flex items-start gap-3">
                                              <img
                                                src={
                                                  archOpt.thumbnailUrl ||
                                                  getOptionPhoto(
                                                    slot.category,
                                                    aIdx + 1
                                                  )
                                                }
                                                alt={archOpt.title}
                                                referrerPolicy="no-referrer"
                                                className="w-16 h-16 rounded-xl object-cover shrink-0 border border-border-warm/60"
                                              />
                                              <div className="flex-1 min-w-0">
                                                <div className="flex items-start justify-between gap-2">
                                                  <div className="min-w-0">
                                                    <span className="font-badge-label text-[10px] uppercase px-2 py-0.5 rounded-full bg-amber-warm-bg text-amber-800 font-bold">
                                                      Backup Candidate
                                                    </span>
                                                    <h4 className="font-bold text-text-espresso text-sm mt-1 truncate">
                                                      {archOpt.title}
                                                    </h4>
                                                  </div>
                                                  <div className="flex items-center gap-1 shrink-0">
                                                    {(activePlan?.days.length ||
                                                      0) > 1 && (
                                                      <select
                                                        aria-label="Move backup option to another day"
                                                        value=""
                                                        onChange={(e) => {
                                                          if (e.target.value) {
                                                            handleMoveOptionToDay(
                                                              archOpt.id,
                                                              e.target.value
                                                            );
                                                          }
                                                        }}
                                                        className="px-2 py-0.5 rounded-full bg-surface-container-low hover:bg-canvas-peach text-text-espresso border border-border-warm text-[11px] font-bold cursor-pointer"
                                                        title="Move this option to another day"
                                                      >
                                                        <option
                                                          value=""
                                                          disabled
                                                        >
                                                          Move...
                                                        </option>
                                                        {activePlan.days
                                                          .filter(
                                                            (d) =>
                                                              d.id !== day.id
                                                          )
                                                          .map((d) => (
                                                            <option
                                                              key={d.id}
                                                              value={d.id}
                                                            >
                                                              → Day{' '}
                                                              {d.dayNumber}
                                                            </option>
                                                          ))}
                                                      </select>
                                                    )}
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        setOptionModal({
                                                          mode: 'EDIT',
                                                          slotId: slot.id,
                                                          slotLabel:
                                                            slot.slotTitle ||
                                                            slot.category,
                                                          category:
                                                            slot.category,
                                                          option: archOpt,
                                                        })
                                                      }
                                                      className="p-1 rounded-full text-text-muted hover:text-text-espresso cursor-pointer"
                                                    >
                                                      <span className="material-symbols-outlined text-[15px]">
                                                        edit
                                                      </span>
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        handleDeleteOption(
                                                          archOpt.id,
                                                          archOpt.title
                                                        )
                                                      }
                                                      className="p-1 rounded-full text-text-muted hover:text-error cursor-pointer"
                                                    >
                                                      <span className="material-symbols-outlined text-[15px]">
                                                        delete
                                                      </span>
                                                    </button>
                                                  </div>
                                                </div>
                                                {archOpt.placeMeta && (
                                                  <p className="text-[11px] font-semibold text-badge-food-saffron mt-0.5 truncate">
                                                    {archOpt.placeMeta}
                                                  </p>
                                                )}
                                                {slot.category === 'TRANSPORT' &&
                                                  (archOpt.transportMode ||
                                                    archOpt.transportFrom ||
                                                    archOpt.transportTo ||
                                                    archOpt.transportNumber) && (
                                                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                                      {archOpt.transportMode && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-badge-transport-bg text-badge-transport-sky border border-badge-transport-border font-badge-label text-[10px] font-bold uppercase">
                                                          <span className="material-symbols-outlined text-[12px]">
                                                            {
                                                              getTransportModeConfig(
                                                                archOpt.transportMode
                                                              ).icon
                                                            }
                                                          </span>
                                                          {
                                                            getTransportModeConfig(
                                                              archOpt.transportMode
                                                            ).label
                                                          }
                                                        </span>
                                                      )}
                                                      {(archOpt.transportFrom ||
                                                        archOpt.transportTo) && (
                                                        <span className="text-[11px] font-bold text-text-espresso">
                                                          {archOpt.transportFrom ||
                                                            'Origin'}{' '}
                                                          →{' '}
                                                          {archOpt.transportTo ||
                                                            'Destination'}
                                                        </span>
                                                      )}
                                                      {archOpt.transportNumber && (
                                                        <span className="font-mono-metric text-[11px] font-bold text-amber-800 bg-amber-warm-bg px-1.5 py-0.5 rounded-full">
                                                          #{archOpt.transportNumber}
                                                        </span>
                                                      )}
                                                    </div>
                                                  )}
                                                {archOpt.description && (
                                                  <p className="text-xs text-text-muted mt-1 line-clamp-2">
                                                    {archOpt.description}
                                                  </p>
                                                )}
                                              </div>
                                            </div>

                                            <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
                                              {archOpt.googleMapsUrl ? (
                                                <a
                                                  href={archOpt.googleMapsUrl}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="text-xs text-primary-container font-bold hover:underline flex items-center gap-1"
                                                >
                                                  <span className="material-symbols-outlined text-[14px]">
                                                    pin_drop
                                                  </span>
                                                  Maps
                                                </a>
                                              ) : (
                                                <span />
                                              )}
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleFinalizeOption(
                                                    slot.id,
                                                    archOpt.id
                                                  )
                                                }
                                                className="px-3.5 py-1.5 rounded-full bg-primary-container hover:bg-coral-hover text-white text-xs font-bold flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                                              >
                                                <span className="material-symbols-outlined text-[14px]">
                                                  swap_horiz
                                                </span>
                                                <span>Swap &amp; Finalize</span>
                                              </button>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ) : (
                              /* ====================================================
                               * BRAINSTORMING MODE SLOT CARD (Screen 1)
                               * ==================================================== */
                              <div className="bg-gradient-to-br from-canvas-cream via-surface-card to-canvas-peach p-6 rounded-3xl border border-border-warm shadow-md">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6 pb-4 bg-gradient-to-r from-badge-food-bg to-amber-warm-bg -mx-6 -mt-6 p-6 rounded-t-3xl border-b border-border-warm">
                                  <div className="flex items-start sm:items-center gap-3">
                                    {isPinnedStay ? (
                                      <span className="px-2.5 py-1 rounded-full bg-badge-activity-bg text-badge-activity-violet border border-badge-activity-border font-badge-label text-[10px] uppercase font-extrabold flex items-center gap-1 shrink-0">
                                        <span className="material-symbols-outlined text-[13px]">
                                          keep
                                        </span>
                                        Pinned at Top
                                      </span>
                                    ) : (
                                      isReorderEnabled && (
                                        <div className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-surface-card border border-border-warm text-text-muted shrink-0 shadow-2xs">
                                          <span
                                            className="material-symbols-outlined text-[16px] cursor-grab active:cursor-grabbing text-primary-container"
                                            title="Drag slot card to reorder chronologically"
                                          >
                                            drag_indicator
                                          </span>
                                          <button
                                            type="button"
                                            disabled={!canMoveUp}
                                            onClick={() =>
                                              handleMoveSlotStep(
                                                day,
                                                slot.id,
                                                -1
                                              )
                                            }
                                            title="Move slot earlier in day"
                                            className="p-0.5 rounded hover:bg-canvas-peach disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                          >
                                            <span className="material-symbols-outlined text-[14px]">
                                              arrow_upward
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            disabled={!canMoveDown}
                                            onClick={() =>
                                              handleMoveSlotStep(
                                                day,
                                                slot.id,
                                                1
                                              )
                                            }
                                            title="Move slot later in day"
                                            className="p-0.5 rounded hover:bg-canvas-peach disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                          >
                                            <span className="material-symbols-outlined text-[14px]">
                                              arrow_downward
                                            </span>
                                          </button>
                                        </div>
                                      )
                                    )}

                                    <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary font-badge-label text-[11px] uppercase font-bold shadow-2xs shrink-0">
                                      {slot.category}
                                      {slot.foodType
                                        ? ` • ${slot.foodType}`
                                        : ''}
                                    </span>
                                    <div>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-[20px] leading-[28px] text-on-surface font-extrabold">
                                          {slot.slotTitle ||
                                            `${slot.category} Comparison`}{' '}
                                          🍜
                                        </h3>
                                        <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary text-[11px] font-badge-label tracking-wider font-extrabold shadow-2xs flex items-center gap-1">
                                          <span>✨</span> BRAINSTORMING MODE
                                        </span>
                                        {(slot.startTime || slot.endTime) && (
                                          <span className="font-mono-metric text-xs text-on-surface-variant font-bold">
                                            {slot.startTime}
                                            {slot.endTime
                                              ? ` – ${slot.endTime}`
                                              : ''}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-[13px] text-on-surface-variant font-medium mt-0.5">
                                        Compare {candidateOptions.length}{' '}
                                        candidate{' '}
                                        {candidateOptions.length === 1
                                          ? 'option'
                                          : 'options'}{' '}
                                        side-by-side and tap Finalize Choice to
                                        lock one in.
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOptionModal({
                                          mode: 'CREATE',
                                          slotId: slot.id,
                                          slotLabel:
                                            slot.slotTitle || slot.category,
                                          category: slot.category,
                                        })
                                      }
                                      className="px-4 py-2 rounded-full bg-primary-container text-on-primary text-xs font-bold hover:bg-coral-hover transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <span className="material-symbols-outlined text-[16px]">
                                        add_circle
                                      </span>
                                      <span>Add Candidate Option</span>
                                    </button>
                                    {(activePlan?.days.length || 0) > 1 &&
                                      (slot.options.length > 0 ||
                                        (slot.category !== 'ACCOMMODATION' &&
                                          slot.category !== 'FOOD')) && (
                                        <div className="relative inline-flex items-center">
                                          <span className="material-symbols-outlined text-[15px] text-primary-container absolute left-3 pointer-events-none">
                                            drive_file_move
                                          </span>
                                          <select
                                            aria-label="Move slot to another day"
                                            value=""
                                            onChange={(e) => {
                                              if (e.target.value) {
                                                handleMoveSlotToDay(
                                                  slot.id,
                                                  e.target.value
                                                );
                                              }
                                            }}
                                            className="pl-8 pr-6 py-2 rounded-full bg-surface-card hover:bg-canvas-peach text-text-espresso border border-border-warm text-xs font-bold appearance-none cursor-pointer transition-colors"
                                            title="Move this item to another day"
                                          >
                                            <option value="" disabled>
                                              Move to Day...
                                            </option>
                                            {activePlan.days
                                              .filter((d) => d.id !== day.id)
                                              .map((d) => (
                                                <option key={d.id} value={d.id}>
                                                  Day {d.dayNumber}
                                                  {d.title
                                                    ? ` — ${d.title}`
                                                    : ''}
                                                </option>
                                              ))}
                                          </select>
                                          <span className="material-symbols-outlined text-[14px] text-text-muted absolute right-2 pointer-events-none">
                                            expand_more
                                          </span>
                                        </div>
                                      )}
                                    <button
                                      type="button"
                                      onClick={() => setEditSlotModal(slot)}
                                      className="p-2 rounded-full bg-surface-card text-on-surface-variant hover:text-on-surface border border-border-warm cursor-pointer"
                                      title="Edit Slot"
                                    >
                                      <span className="material-symbols-outlined text-[16px]">
                                        edit
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSlot(slot.id)}
                                      className="p-2 rounded-full bg-surface-card text-on-surface-variant hover:text-error border border-border-warm cursor-pointer"
                                      title="Delete Slot"
                                    >
                                      <span className="material-symbols-outlined text-[16px]">
                                        delete
                                      </span>
                                    </button>
                                  </div>
                                </div>

                                {slot.options.length === 0 ? (
                                  <div className="text-center py-8 border border-dashed border-border-warm rounded-2xl bg-surface-card/70">
                                    <p className="text-sm font-bold text-text-espresso mb-1">
                                      No candidate options brainstormed for this
                                        slot yet
                                    </p>
                                    <p className="text-xs text-text-muted mb-4">
                                      {slot.category === 'FOOD' ||
                                      slot.category === 'ACCOMMODATION'
                                        ? 'Paste a Google Maps link to auto-populate place name, photo & details!'
                                        : 'Add 2 or 3 candidate places to compare and vote on!'}
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOptionModal({
                                          mode: 'CREATE',
                                          slotId: slot.id,
                                          slotLabel:
                                            slot.slotTitle || slot.category,
                                          category: slot.category,
                                        })
                                      }
                                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary-container hover:bg-coral-hover text-white text-xs font-bold shadow-xs transition cursor-pointer"
                                    >
                                      <span className="material-symbols-outlined text-[16px]">
                                        add_circle
                                      </span>
                                      Add First Candidate Option
                                    </button>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                    {slot.options.map((opt, oIdx) => {
                                      const optionLetter = String.fromCharCode(
                                        65 + oIdx
                                      );
                                      const pillStyles = [
                                        'bg-badge-food-bg text-badge-food-saffron border-badge-food-border',
                                        'bg-teal-marine-bg text-secondary border-teal-marine-border',
                                        'bg-amber-warm-bg text-tertiary-container border-border-warm',
                                      ];
                                      const pillClass =
                                        pillStyles[oIdx % pillStyles.length];
                                      const voteCount =
                                        votesByOptionId[opt.id] ??
                                        (oIdx === 0 ? 2 : oIdx === 1 ? 1 : 0);

                                      return (
                                        <div
                                          key={opt.id}
                                          className="bg-surface-card rounded-2xl p-5 border border-border-warm shadow-2xs hover:shadow-md hover:border-primary-container/40 flex flex-col justify-between transition-all group"
                                        >
                                          <div>
                                            <div className="flex items-center justify-between mb-3">
                                              <span
                                                className={`font-badge-label text-[11px] px-2.5 py-0.5 rounded-full border uppercase font-bold ${pillClass}`}
                                              >
                                                Option {optionLetter} • Candidate
                                              </span>
                                              <div className="flex items-center gap-1">
                                                {(activePlan?.days.length ||
                                                  0) > 1 && (
                                                  <select
                                                    aria-label="Move candidate option to another day"
                                                    value=""
                                                    onChange={(e) => {
                                                      if (e.target.value) {
                                                        handleMoveOptionToDay(
                                                          opt.id,
                                                          e.target.value
                                                        );
                                                      }
                                                    }}
                                                    className="px-2 py-0.5 rounded-full bg-surface-container-low hover:bg-canvas-peach text-text-espresso border border-border-warm text-[11px] font-bold cursor-pointer"
                                                    title="Move this option to another day"
                                                  >
                                                    <option value="" disabled>
                                                      Move...
                                                    </option>
                                                    {activePlan.days
                                                      .filter(
                                                        (d) => d.id !== day.id
                                                      )
                                                      .map((d) => (
                                                        <option
                                                          key={d.id}
                                                          value={d.id}
                                                        >
                                                          → Day {d.dayNumber}
                                                        </option>
                                                      ))}
                                                  </select>
                                                )}
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setOptionModal({
                                                      mode: 'EDIT',
                                                      slotId: slot.id,
                                                      slotLabel:
                                                        slot.slotTitle ||
                                                        slot.category,
                                                      category: slot.category,
                                                      option: opt,
                                                    })
                                                  }
                                                  className="p-1 rounded-full text-text-muted hover:text-text-espresso cursor-pointer"
                                                  title="Edit Option"
                                                >
                                                  <span className="material-symbols-outlined text-[15px]">
                                                    edit
                                                  </span>
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleDeleteOption(
                                                      opt.id,
                                                      opt.title
                                                    )
                                                  }
                                                  className="p-1 rounded-full text-text-muted hover:text-error cursor-pointer"
                                                  title="Delete Option"
                                                >
                                                  <span className="material-symbols-outlined text-[15px]">
                                                    delete
                                                  </span>
                                                </button>
                                              </div>
                                            </div>

                                            <div className="w-full h-36 rounded-2xl overflow-hidden bg-canvas-peach mb-3 ring-1 ring-border-warm/50 group-hover:scale-[1.02] transition-transform">
                                              <img
                                                src={
                                                  opt.thumbnailUrl ||
                                                  getOptionPhoto(
                                                    slot.category,
                                                    oIdx
                                                  )
                                                }
                                                alt={opt.title}
                                                referrerPolicy="no-referrer"
                                                className="w-full h-full object-cover"
                                              />
                                            </div>

                                            <h4 className="text-[18px] leading-[26px] text-on-surface font-extrabold">
                                              {opt.title}
                                            </h4>

                                            {slot.category === 'TRANSPORT' &&
                                              (opt.transportMode ||
                                                opt.transportFrom ||
                                                opt.transportTo ||
                                                opt.transportNumber) && (
                                                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                                  {opt.transportMode && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-badge-transport-bg border border-badge-transport-border text-badge-transport-sky font-badge-label text-[10px] font-bold uppercase">
                                                      <span className="material-symbols-outlined text-[13px]">
                                                        {
                                                          getTransportModeConfig(
                                                            opt.transportMode
                                                          ).icon
                                                        }
                                                      </span>
                                                      {
                                                        getTransportModeConfig(
                                                          opt.transportMode
                                                        ).label
                                                      }
                                                    </span>
                                                  )}
                                                  {(opt.transportFrom ||
                                                    opt.transportTo) && (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-canvas-peach border border-border-warm text-text-espresso text-[11px] font-bold">
                                                      <span>
                                                        {opt.transportFrom ||
                                                          'Origin'}
                                                      </span>
                                                      <span className="material-symbols-outlined text-[12px] text-primary-container">
                                                        arrow_forward
                                                      </span>
                                                      <span>
                                                        {opt.transportTo ||
                                                          'Destination'}
                                                      </span>
                                                    </span>
                                                  )}
                                                  {opt.transportNumber && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-warm-bg border border-border-warm text-amber-900 font-mono-metric text-[11px] font-bold">
                                                      {opt.transportMode ===
                                                      'FLIGHT'
                                                        ? `Flight ${opt.transportNumber}`
                                                        : `Train ${opt.transportNumber}`}
                                                    </span>
                                                  )}
                                                </div>
                                              )}

                                            {opt.placeMeta && (
                                              <p className="text-xs font-bold text-badge-food-saffron mt-0.5 truncate">
                                                {opt.placeMeta}
                                              </p>
                                            )}

                                            {opt.placeAddress && (
                                              <p className="text-[11px] text-text-muted mt-0.5 line-clamp-1">
                                                {opt.placeAddress}
                                              </p>
                                            )}

                                            {opt.description && (
                                              <p className="text-[13px] text-on-surface-variant mt-1.5 whitespace-pre-line">
                                                {opt.description}
                                              </p>
                                            )}

                                            <div className="mt-4 space-y-2">
                                              {opt.bookingText && (
                                                <div className="flex items-center gap-2 text-xs text-on-surface font-medium">
                                                  <span className="material-symbols-outlined text-[16px] text-badge-food-saffron shrink-0">
                                                    receipt_long
                                                  </span>
                                                  <span className="truncate">
                                                    {opt.bookingText}
                                                  </span>
                                                </div>
                                              )}

                                              {opt.googleMapsUrl && (
                                                <a
                                                  href={opt.googleMapsUrl}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="inline-flex items-center gap-1.5 text-xs text-primary-container hover:text-coral-hover font-bold hover:underline"
                                                >
                                                  <span className="material-symbols-outlined text-[15px]">
                                                    pin_drop
                                                  </span>
                                                  <span>
                                                    Open in Google Maps
                                                  </span>
                                                  <span className="material-symbols-outlined text-[13px]">
                                                    north_east
                                                  </span>
                                                </a>
                                              )}

                                              {/* Attachments */}
                                              {opt.attachments.map((att) => (
                                                <div
                                                  key={att.id}
                                                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-canvas-peach border border-border-warm text-xs"
                                                >
                                                  <a
                                                    href={`/api/attachments/${att.id}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="font-semibold text-text-espresso hover:text-primary-container truncate max-w-[160px]"
                                                  >
                                                    📎 {att.fileName}
                                                  </a>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleDeleteAttachment(
                                                        att.id,
                                                        att.fileName
                                                      )
                                                    }
                                                    className="text-text-muted hover:text-error cursor-pointer"
                                                  >
                                                    <span className="material-symbols-outlined text-[14px]">
                                                      close
                                                    </span>
                                                  </button>
                                                </div>
                                              ))}
                                            </div>
                                          </div>

                                          <div className="mt-5 pt-4 flex items-center justify-between border-t border-border-subtle">
                                            <div className="flex items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setVotesByOptionId((prev) => ({
                                                    ...prev,
                                                    [opt.id]: voteCount + 1,
                                                  }))
                                                }
                                                className="px-2.5 py-1 rounded-full hover:bg-coral-subtle text-primary-container transition-colors flex items-center gap-1 cursor-pointer"
                                                title="Vote for this candidate"
                                              >
                                                <span className="material-symbols-outlined text-[18px]">
                                                  favorite
                                                </span>
                                                <span className="font-mono-metric text-xs font-bold">
                                                  {voteCount}
                                                </span>
                                              </button>

                                              {slot.category !== 'FOOD' &&
                                                slot.category !==
                                                  'ACCOMMODATION' && (
                                                  <label
                                                    className="p-1.5 rounded-full hover:bg-canvas-peach text-text-muted hover:text-text-espresso transition-colors cursor-pointer"
                                                    title="Attach Voucher PDF/Image"
                                                  >
                                                    <span className="material-symbols-outlined text-[17px]">
                                                      attach_file
                                                    </span>
                                                    <input
                                                      type="file"
                                                      accept=".pdf,.png,.jpg,.jpeg,.webp"
                                                      className="hidden"
                                                      onChange={(e) => {
                                                        const f =
                                                          e.target.files?.[0];
                                                        if (f) {
                                                          handleUploadAttachment(
                                                            opt.id,
                                                            f
                                                          );
                                                          e.target.value = '';
                                                        }
                                                      }}
                                                    />
                                                  </label>
                                                )}
                                            </div>

                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleFinalizeOption(
                                                  slot.id,
                                                  opt.id
                                                )
                                              }
                                              className="px-4 py-2 bg-primary-container text-on-primary rounded-full text-xs font-bold hover:bg-coral-hover shadow-xs hover:shadow active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                                            >
                                              <span className="material-symbols-outlined text-[16px]">
                                                verified
                                              </span>
                                              <span>Finalize Choice</span>
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                <div className="mt-5 p-3.5 rounded-2xl bg-surface-card border border-border-warm flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                                  <div className="flex items-center gap-2 text-on-surface-variant text-[13px] font-medium">
                                    <span className="material-symbols-outlined text-[20px] text-amber-sun">
                                      lightbulb
                                    </span>
                                    <span>
                                      Finalizing one candidate automatically
                                      archives the others into the{' '}
                                      <strong className="text-on-surface">
                                        Day {day.dayNumber} Backup Drawer
                                      </strong>{' '}
                                      for zero lost research.
                                    </span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Day Archived Candidates Drawer Summary Banner */}
                  {totalArchivedInDay > 0 && (
                    <div className="mt-8 bg-gradient-to-r from-canvas-cream to-canvas-peach border border-border-warm rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-2xs">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-warm-bg border border-border-warm flex items-center justify-center shadow-inner text-badge-food-saffron shrink-0">
                          <span className="material-symbols-outlined text-[24px]">
                            archive
                          </span>
                        </div>
                        <div>
                          <h4 className="text-[18px] text-on-surface font-extrabold flex items-center gap-1.5">
                            Day {day.dayNumber} Archived Candidates Drawer 📂
                          </h4>
                          <p className="text-[13px] text-on-surface-variant font-medium">
                            {totalArchivedInDay} archived backup{' '}
                            {totalArchivedInDay === 1
                              ? 'option'
                              : 'options'}{' '}
                            saved. Revisit, compare, or restore anytime without
                            cluttering your master plan.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextState: Record<string, boolean> = {
                            ...openArchiveSlotIds,
                          };
                          day.slots.forEach((s) => {
                            if (
                              s.options.some((o) => o.status === 'ARCHIVED')
                            ) {
                              nextState[s.id] = !nextState[s.id];
                            }
                          });
                          setOpenArchiveSlotIds(nextState);
                        }}
                        className="px-5 py-2.5 bg-surface-card hover:bg-canvas-peach text-primary-container border border-border-warm rounded-full text-[13px] font-bold shadow-2xs hover:shadow transition-all flex items-center gap-2 shrink-0 cursor-pointer"
                      >
                        <span>
                          Toggle Backup Drawers ({totalArchivedInDay})
                        </span>
                        <span className="material-symbols-outlined text-[18px]">
                          open_in_browser
                        </span>
                      </button>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      </main>

      {/* Sunlit Footer */}
      <footer className="w-full bg-surface-card border-t border-border-subtle py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-amber-warm-bg flex items-center justify-center text-primary-container">
              <span className="material-symbols-outlined text-[16px]">
                explore
              </span>
            </div>
            <span className="text-[13px] text-on-surface-variant font-medium">
              © 2026 Tripganizer Studio. Sunlit Wanderlust Edition ☀️
            </span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setIsMobileCompanion(true)}
              className="text-[13px] text-on-surface-variant hover:text-primary-container transition-colors font-medium cursor-pointer"
            >
              Mobile Companion
            </button>
            <button
              type="button"
              onClick={() => setShowPdfModal(true)}
              className="text-[13px] text-on-surface-variant hover:text-primary-container transition-colors font-medium cursor-pointer"
            >
              Export PDF
            </button>
            <Link
              href="/trips"
              className="text-[13px] text-on-surface-variant hover:text-primary-container transition-colors font-medium"
            >
              All Trips
            </Link>
          </div>
        </div>
      </footer>

      {/* MODALS */}
      {newSlotModal && (
        <CreateSlotModal
          modalData={newSlotModal}
          onClose={() => setNewSlotModal(null)}
          onCreated={async () => {
            setNewSlotModal(null);
            await refreshTripData(activePlan.id);
            showToast('Slot added to day!');
          }}
        />
      )}

      {optionModal && (
        <OptionFormModal
          modalData={optionModal}
          onClose={() => setOptionModal(null)}
          onSaved={async () => {
            setOptionModal(null);
            await refreshTripData(activePlan.id);
            showToast('Option saved!');
          }}
        />
      )}

      {showPeriodModal && (
        <TripPeriodModal
          trip={trip}
          onClose={() => setShowPeriodModal(false)}
          onSaved={async () => {
            setShowPeriodModal(false);
            await refreshTripData(activePlan.id);
            showToast('Trip dates & period updated!');
          }}
        />
      )}

      {showPlanModal && (
        <PlanVersionModal
          tripId={trip.id}
          modalData={showPlanModal}
          onClose={() => setShowPlanModal(null)}
          onSaved={async (newPlanId) => {
            setShowPlanModal(null);
            await refreshTripData(newPlanId || activePlan.id);
            showToast('Plan version saved!');
          }}
        />
      )}

      {showPdfModal && activePlan && (
        <ExportPdfModal
          trip={trip}
          plan={activePlan}
          onClose={() => setShowPdfModal(false)}
        />
      )}

      {editDayModal && (
        <EditDayModal
          tripId={trip.id}
          planId={activePlan.id}
          day={editDayModal}
          onClose={() => setEditDayModal(null)}
          onSaved={async () => {
            setEditDayModal(null);
            await refreshTripData(activePlan.id);
            showToast('Day details updated.');
          }}
        />
      )}

      {editSlotModal && (
        <EditSlotModal
          slot={editSlotModal}
          days={activePlan?.days}
          onClose={() => setEditSlotModal(null)}
          onSaved={async () => {
            setEditSlotModal(null);
            await refreshTripData(activePlan.id);
            showToast('Slot updated.');
          }}
        />
      )}
    </div>
  );
}
