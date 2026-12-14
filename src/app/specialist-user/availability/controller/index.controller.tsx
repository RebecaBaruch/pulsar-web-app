"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AvailabilityView } from "../view/index.view";
import { useWeeklyAvailability } from "../hooks/useWeeklyAvailability";
import { useSpecificBlocks } from "../hooks/useSpecificBlocks";
import type { AvailabilityTab } from "../components/AvailabilityTabs";
import type { ConflictingAppointment } from "../components/ConflictModal";
import { RoutesUrls } from "@/utils/enum/routes-url";
import {
  createAvailabilityBlock,
  deleteAvailabilityBlock,
  fetchAvailabilityBlocks,
  fetchSpecialistCalendar,
  fetchWeeklyAvailabilities,
  patchAvailabilityDay,
  upsertAvailabilityRange,
  deleteAvailability,
  SpecialistApiError,
} from "../../services/specialistApi";
import { buildAvailabilityBlockPayload } from "../../services/availabilityBlockMapper";
import {
  conflictsForTimeRangeOnWeekday,
  conflictsInDateTimeRange,
  conflictsOnWeekday,
} from "../../services/availabilityConflicts";

export default function AvailabilityController() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AvailabilityTab>("weekly");
  const [loading, setLoading] = useState(true);

  const [isConflictModalOpen, setIsConflictModalOpen] = useState(false);
  const [conflictingAppointments, setConflictingAppointments] = useState<
    ConflictingAppointment[]
  >([]);

  const weeklyAvailability = useWeeklyAvailability();
  const specificBlocks = useSpecificBlocks();
  const saveTimerRef = useRef<number | null>(null);

  const openConflictModal = (appointments: ConflictingAppointment[]) => {
    setConflictingAppointments(appointments);
    setIsConflictModalOpen(true);
  };

  const loadCalendarAppointments = async (referenceDate = new Date()) => {
    return fetchSpecialistCalendar({
      viewMode: "semana",
      referenceDate,
    });
  };

  const handleAvailabilityConflict = async (
    error: unknown,
    resolveConflicts: () => Promise<ConflictingAppointment[]>,
  ) => {
    if (!(error instanceof SpecialistApiError) || error.status !== 409) {
      return false;
    }

    try {
      const conflicts = await resolveConflicts();
      if (conflicts.length > 0) {
        openConflictModal(conflicts);
      } else {
        toast.error(
          "Não foi possível concluir a alteração porque há sessões futuras no período.",
        );
      }
    } catch {
      toast.error(
        "Há conflito com sessões agendadas. Revise sua agenda antes de continuar.",
      );
    }
    return true;
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [week, blocks] = await Promise.all([
          fetchWeeklyAvailabilities(),
          fetchAvailabilityBlocks(),
        ]);
        if (cancelled) return;
        weeklyAvailability.setWeeklyDays(week);
        specificBlocks.setBlockedList(blocks);
      } catch {
        if (!cancelled) {
          toast.error("Não foi possível carregar disponibilidade.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleDay = async (index: number) => {
    const day = weeklyAvailability.weeklyDays[index];
    if (!day?.dayOfWeek) {
      weeklyAvailability.toggleDay(index);
      return;
    }

    const nextEnabled = !day.enabled;
    weeklyAvailability.toggleDay(index);

    try {
      await patchAvailabilityDay(day.dayOfWeek, nextEnabled);
    } catch (error) {
      weeklyAvailability.toggleDay(index);
      const handled = await handleAvailabilityConflict(error, async () => {
        const appointments = await loadCalendarAppointments();
        return conflictsOnWeekday(appointments, day.dayOfWeek!);
      });
      if (!handled) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Erro ao atualizar disponibilidade do dia.",
        );
      }
    }
  };

  const handleTimeChange = (
    dayIndex: number,
    rangeId: string,
    field: "start" | "end",
    value: string,
  ) => {
    const day = weeklyAvailability.weeklyDays[dayIndex];
    const range = day?.ranges.find((r) => r.id === rangeId);
    if (!day?.dayOfWeek || !range) return;

    const nextStart = field === "start" ? value : range.start;
    const nextEnd = field === "end" ? value : range.end;

    weeklyAvailability.updateTime(dayIndex, rangeId, field, value);

    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        await upsertAvailabilityRange({
          backendId: range.backendId,
          dayOfWeek: day.dayOfWeek!,
          start: nextStart,
          end: nextEnd,
        });
      } catch (error) {
        weeklyAvailability.updateTime(dayIndex, rangeId, field, range[field]);
        const handled = await handleAvailabilityConflict(error, async () => {
          const appointments = await loadCalendarAppointments();
          return conflictsForTimeRangeOnWeekday(
            appointments,
            day.dayOfWeek!,
            nextStart,
            nextEnd,
          );
        });
        if (!handled) {
          toast.error(
            error instanceof Error ? error.message : "Erro ao salvar horário.",
          );
        }
      }
    }, 700);
  };

  const handleAddRange = async (dayIndex: number) => {
    const day = weeklyAvailability.weeklyDays[dayIndex];
    const newRange = weeklyAvailability.addRange(dayIndex);
    if (!day?.dayOfWeek || !newRange) return;

    try {
      await upsertAvailabilityRange({
        dayOfWeek: day.dayOfWeek,
        start: newRange.start,
        end: newRange.end,
      });
      const week = await fetchWeeklyAvailabilities();
      weeklyAvailability.setWeeklyDays(week);
    } catch (error) {
      weeklyAvailability.removeRange(dayIndex, newRange.id);
      const handled = await handleAvailabilityConflict(error, async () => {
        const appointments = await loadCalendarAppointments();
        return conflictsForTimeRangeOnWeekday(
          appointments,
          day.dayOfWeek!,
          newRange.start,
          newRange.end,
        );
      });
      if (!handled) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Erro ao adicionar faixa de horário.",
        );
      }
    }
  };

  const handleRemoveRange = async (dayIndex: number, rangeId: string) => {
    const day = weeklyAvailability.weeklyDays[dayIndex];
    const range = day?.ranges.find((r) => r.id === rangeId);

    weeklyAvailability.removeRange(dayIndex, rangeId);

    if (range?.backendId) {
      try {
        await deleteAvailability(range.backendId);
      } catch (error) {
        if (day) {
          weeklyAvailability.setWeeklyDays((prev) =>
            prev.map((item, idx) =>
              idx === dayIndex
                ? { ...item, ranges: [...item.ranges, range] }
                : item,
            ),
          );
        }
        const handled = await handleAvailabilityConflict(error, async () => {
          const appointments = await loadCalendarAppointments();
          return day?.dayOfWeek
            ? conflictsOnWeekday(appointments, day.dayOfWeek)
            : [];
        });
        if (!handled) {
          toast.error(
            error instanceof Error
              ? error.message
              : "Erro ao remover faixa de horário.",
          );
        }
      }
    }
  };

  const handleAddBlockWithValidation = async () => {
    try {
      await createAvailabilityBlock({
        blockType: specificBlocks.blockType,
        startDate: specificBlocks.startDate,
        endDate: specificBlocks.endDate || specificBlocks.startDate,
        startTime: specificBlocks.startTime,
        endTime: specificBlocks.endTime,
        reason: specificBlocks.reason,
      });
      const blocks = await fetchAvailabilityBlocks();
      specificBlocks.setBlockedList(blocks);
      specificBlocks.setBlockType("");
      specificBlocks.setStartDate("");
      specificBlocks.setEndDate("");
      specificBlocks.setStartTime("08:00");
      specificBlocks.setEndTime("18:00");
      specificBlocks.setReason("");
      toast.success("Bloqueio criado.");
    } catch (error) {
      const handled = await handleAvailabilityConflict(error, async () => {
        const payload = buildAvailabilityBlockPayload({
          blockType: specificBlocks.blockType,
          startDate: specificBlocks.startDate,
          endDate: specificBlocks.endDate || specificBlocks.startDate,
          startTime: specificBlocks.startTime,
          endTime: specificBlocks.endTime,
        });
        const appointments = await loadCalendarAppointments(
          new Date(payload.startsAt),
        );
        return conflictsInDateTimeRange(
          appointments,
          new Date(payload.startsAt),
          new Date(payload.endsAt),
        );
      });
      if (!handled) {
        toast.error(
          error instanceof Error ? error.message : "Erro ao criar bloqueio.",
        );
      }
    }
  };

  const handleRemoveBlock = async (id: string) => {
    const previous = specificBlocks.blockedList;
    specificBlocks.handleRemoveBlock(id);
    try {
      await deleteAvailabilityBlock(id);
    } catch (error) {
      specificBlocks.setBlockedList(previous);
      toast.error(
        error instanceof Error ? error.message : "Erro ao remover bloqueio.",
      );
    }
  };

  const handleGoToAgenda = () => {
    setIsConflictModalOpen(false);
    router.push(RoutesUrls.SPECIALIST_SCHEDULE);
  };

  if (loading) {
    return (
      <div className="h-40 animate-pulse rounded-lg bg-gray-light" aria-hidden />
    );
  }

  return (
    <AvailabilityView
      activeTab={activeTab}
      onTabChange={setActiveTab}
      weeklyDays={weeklyAvailability.weeklyDays}
      onToggleDay={handleToggleDay}
      onToggleAccordion={weeklyAvailability.toggleAccordion}
      onAddRange={handleAddRange}
      onRemoveRange={handleRemoveRange}
      onTimeChange={handleTimeChange}
      blockedList={specificBlocks.blockedList}
      blockType={specificBlocks.blockType}
      setBlockType={specificBlocks.setBlockType}
      startDate={specificBlocks.startDate}
      setStartDate={specificBlocks.setStartDate}
      endDate={specificBlocks.endDate}
      setEndDate={specificBlocks.setEndDate}
      startTime={specificBlocks.startTime}
      setStartTime={specificBlocks.setStartTime}
      endTime={specificBlocks.endTime}
      setEndTime={specificBlocks.setEndTime}
      reason={specificBlocks.reason}
      setReason={specificBlocks.setReason}
      onAddBlock={handleAddBlockWithValidation}
      onRemoveBlock={handleRemoveBlock}
      isConflictModalOpen={isConflictModalOpen}
      conflictingAppointments={conflictingAppointments}
      onCloseConflictModal={() => setIsConflictModalOpen(false)}
      onGoToAgenda={handleGoToAgenda}
    />
  );
}