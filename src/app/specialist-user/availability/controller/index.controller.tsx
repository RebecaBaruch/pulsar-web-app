"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AvailabilityView } from "../view/index.view";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import { Skeleton } from "@/components/Skeleton";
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
import { conflictsInDateTimeRange } from "../../services/availabilityConflicts";
import { timeRangeIsSaveable } from "../timeRangeValidation";

function weeklyAvailabilityErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }
  return fallback;
}

export default function AvailabilityController() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AvailabilityTab>("weekly");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [savingRangeId, setSavingRangeId] = useState<string | null>(null);
  const [isCreatingBlock, setIsCreatingBlock] = useState(false);
  const [removingBlockId, setRemovingBlockId] = useState<string | null>(null);

  const [isConflictModalOpen, setIsConflictModalOpen] = useState(false);
  const [conflictingAppointments, setConflictingAppointments] = useState<
    ConflictingAppointment[]
  >([]);

  const weeklyAvailability = useWeeklyAvailability();
  const specificBlocks = useSpecificBlocks();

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

  const handleBlockConflict = async (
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
          "Não foi possível criar o bloqueio porque há sessões futuras neste período.",
        );
      }
    } catch {
      toast.error(
        "Há conflito com sessões agendadas. Revise sua agenda antes de criar o bloqueio.",
      );
    }
    return true;
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setLoadError(false);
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
          setLoadError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryKey]);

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
      toast.error(
        weeklyAvailabilityErrorMessage(
          error,
          "Erro ao atualizar disponibilidade do dia.",
        ),
      );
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

    if (!range.isDraft && !range.isEditing) {
      weeklyAvailability.startEditingRange(dayIndex, rangeId);
    }
    weeklyAvailability.updateTime(dayIndex, rangeId, field, value);
  };

  const handleBeginEditRange = (dayIndex: number, rangeId: string) => {
    weeklyAvailability.startEditingRange(dayIndex, rangeId);
  };

  const handleAddRange = (dayIndex: number) => {
    weeklyAvailability.addRange(dayIndex);
  };

  const handleCancelRangeChanges = (dayIndex: number, rangeId: string) => {
    weeklyAvailability.cancelRangeChanges(dayIndex, rangeId);
  };

  const handleSaveRange = async (dayIndex: number, rangeId: string) => {
    const day = weeklyAvailability.weeklyDays[dayIndex];
    const range = day?.ranges.find((r) => r.id === rangeId);
    if (!day?.dayOfWeek || !range) return;
    if (!range.isDraft && !range.isEditing) return;

    const baseline =
      range.isEditing && range.savedStart != null && range.savedEnd != null
        ? { start: range.savedStart, end: range.savedEnd }
        : undefined;

    if (
      !timeRangeIsSaveable(
        day.ranges,
        rangeId,
        range.start,
        range.end,
        baseline,
      )
    ) {
      toast.error(
        "Informe um horário válido que não sobreponha outra faixa deste dia.",
      );
      return;
    }

    const isNew = Boolean(range.isDraft);

    setSavingRangeId(rangeId);
    try {
      await upsertAvailabilityRange({
        backendId: range.backendId,
        dayOfWeek: day.dayOfWeek,
        start: range.start,
        end: range.end,
      });
      const week = await fetchWeeklyAvailabilities();
      weeklyAvailability.setWeeklyDays(week);
    } catch (error) {
      toast.error(
        weeklyAvailabilityErrorMessage(
          error,
          isNew
            ? "Erro ao adicionar faixa de horário."
            : "Erro ao salvar horário.",
        ),
      );
    } finally {
      setSavingRangeId(null);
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
        toast.error(
          weeklyAvailabilityErrorMessage(
            error,
            "Erro ao remover faixa de horário.",
          ),
        );
      }
    }
  };

  const handleAddBlockWithValidation = async () => {
    setIsCreatingBlock(true);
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
      const handled = await handleBlockConflict(error, async () => {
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
    } finally {
      setIsCreatingBlock(false);
    }
  };

  const handleRemoveBlock = async (id: string) => {
    setRemovingBlockId(id);
    try {
      await deleteAvailabilityBlock(id);
      specificBlocks.handleRemoveBlock(id);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Erro ao remover bloqueio.",
      );
    } finally {
      setRemovingBlockId(null);
    }
  };

  const handleGoToAgenda = () => {
    setIsConflictModalOpen(false);
    router.push(RoutesUrls.SPECIALIST_SCHEDULE);
  };

  if (loading) {
    return (
      <div
        className="flex w-full flex-col gap-6"
        aria-busy="true"
        aria-label="Carregando disponibilidade"
      >
        <Skeleton className="h-8 w-52 rounded-md" />
        <Skeleton className="h-10 w-64 rounded-md" />
        <Skeleton className="h-72 w-full rounded-lg" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex w-full flex-col gap-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
            Disponibilidade
          </h1>
          <p className="text-xs text-gray-500 md:text-sm">
            Configure os horários e datas disponíveis para atendimento.
          </p>
        </div>
        <section className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center">
          <p className="font-medium text-gray-darkest">
            Não foi possível carregar a disponibilidade
          </p>
          <p className="mt-2 text-sm text-gray-600">
            Tente novamente em instantes. Se o problema continuar, entre em contato
            com o suporte.
          </p>
          <div className="mt-4 flex justify-center">
            <PrimaryButton
              text="Tentar novamente"
              onClick={() => setRetryKey((key) => key + 1)}
            />
          </div>
        </section>
      </div>
    );
  }

  return (
    <AvailabilityView
      activeTab={activeTab}
      onTabChange={setActiveTab}
      weeklyDays={weeklyAvailability.weeklyDays}
      savingRangeId={savingRangeId}
      onToggleDay={handleToggleDay}
      onToggleAccordion={weeklyAvailability.toggleAccordion}
      onAddRange={handleAddRange}
      onBeginEditRange={handleBeginEditRange}
      onCancelRangeChanges={handleCancelRangeChanges}
      onSaveRange={handleSaveRange}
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
      isCreatingBlock={isCreatingBlock}
      removingBlockId={removingBlockId}
      isConflictModalOpen={isConflictModalOpen}
      conflictingAppointments={conflictingAppointments}
      onCloseConflictModal={() => setIsConflictModalOpen(false)}
      onGoToAgenda={handleGoToAgenda}
    />
  );
}