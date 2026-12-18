import { useState } from "react";
import { DayAvailability } from "../types";

const DEFAULT_WEEK: DayAvailability[] = [
    {
      dayName: "Segunda",
      enabled: true,
      isOpen: true,
      ranges: [{ id: "1", start: "09:00", end: "17:00" }],
    },
    {
      dayName: "Terça",
      enabled: true,
      isOpen: false,
      ranges: [{ id: "2", start: "09:00", end: "17:00" }],
    },
    {
      dayName: "Quarta",
      enabled: true,
      isOpen: false,
      ranges: [{ id: "3", start: "09:00", end: "17:00" }],
    },
    {
      dayName: "Quinta",
      enabled: true,
      isOpen: false,
      ranges: [{ id: "4", start: "09:00", end: "17:00" }],
    },
    {
      dayName: "Sexta",
      enabled: true,
      isOpen: false,
      ranges: [{ id: "5", start: "09:00", end: "17:00" }],
    },
    {
      dayName: "Sábado",
      enabled: false,
      isOpen: false,
      ranges: [{ id: "6", start: "09:00", end: "13:00" }],
    },
    {
      dayName: "Domingo",
      enabled: false,
      isOpen: false,
      ranges: [{ id: "7", start: "09:00", end: "13:00" }],
    },
];

export function useWeeklyAvailability() {
  const [weeklyDays, setWeeklyDays] = useState<DayAvailability[]>(DEFAULT_WEEK);

  // Altera o switch Ativo/Inativo do dia e fecha o accordion se desativado
  const toggleDay = (index: number) => {
    setWeeklyDays((prev) =>
      prev.map((day, i) => {
        if (i === index) {
          const nextEnabled = !day.enabled;
          return {
            ...day,
            enabled: nextEnabled,
            isOpen: nextEnabled ? day.isOpen : false,
          };
        }
        return day;
      })
    );
  };

  // Abre/Fecha o accordion do dia
  const toggleAccordion = (index: number) => {
    setWeeklyDays((prev) =>
      prev.map((day, i) =>
        i === index ? { ...day, isOpen: !day.isOpen } : day
      )
    );
  };

  // Adiciona rascunho local (sem horário) até o usuário salvar
  const addRange = (dayIndex: number) => {
    let newRange: {
      id: string;
      start: string;
      end: string;
      isDraft: boolean;
    } | null = null;

    setWeeklyDays((prev) => {
      const day = prev[dayIndex];
      if (
        !day ||
        day.ranges.some((range) => range.isDraft || range.isEditing)
      ) {
        return prev;
      }
      newRange = {
        id: Math.random().toString(36).substring(2, 9),
        start: "",
        end: "",
        isDraft: true,
      };
      return prev.map((item, i) =>
        i === dayIndex
          ? { ...item, ranges: [...item.ranges, newRange!] }
          : item,
      );
    });

    return newRange;
  };

  // Remove uma faixa de horário
  const removeRange = (dayIndex: number, rangeId: string) => {
    setWeeklyDays((prev) =>
      prev.map((day, i) =>
        i === dayIndex
          ? { ...day, ranges: day.ranges.filter((r) => r.id !== rangeId) }
          : day
      )
    );
  };

  const startEditingRange = (dayIndex: number, rangeId: string) => {
    setWeeklyDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIndex) return day;
        if (day.ranges.some((range) => range.isDraft || range.isEditing)) {
          return day;
        }
        return {
          ...day,
          ranges: day.ranges.map((range) => {
            if (range.id !== rangeId || range.isDraft) return range;
            return {
              ...range,
              isEditing: true,
              savedStart: range.start,
              savedEnd: range.end,
            };
          }),
        };
      }),
    );
  };

  const cancelRangeChanges = (dayIndex: number, rangeId: string) => {
    setWeeklyDays((prev) =>
      prev.map((day, i) => {
        if (i !== dayIndex) return day;
        return {
          ...day,
          ranges: day.ranges.flatMap((range) => {
            if (range.id !== rangeId) return [range];
            if (range.isDraft) return [];
            if (range.isEditing) {
              return [
                {
                  ...range,
                  isEditing: false,
                  start: range.savedStart ?? range.start,
                  end: range.savedEnd ?? range.end,
                  savedStart: undefined,
                  savedEnd: undefined,
                },
              ];
            }
            return [range];
          }),
        };
      }),
    );
  };

  // Altera o valor de horário de início ou fim
  const updateTime = (
    dayIndex: number,
    rangeId: string,
    field: "start" | "end",
    value: string
  ) => {
    setWeeklyDays((prev) =>
      prev.map((day, i) => {
        if (i === dayIndex) {
          return {
            ...day,
            ranges: day.ranges.map((range) =>
              range.id === rangeId ? { ...range, [field]: value } : range
            ),
          };
        }
        return day;
      })
    );
  };

  return {
    weeklyDays,
    setWeeklyDays,
    toggleDay,
    toggleAccordion,
    addRange,
    removeRange,
    updateTime,
    startEditingRange,
    cancelRangeChanges,
  };
}