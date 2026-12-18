import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";
import { Skeleton } from "@/components/Skeleton";

type CalendarDatesLoadingProps = {
  label?: string;
};

export function CalendarDatesLoadingBadge({
  label = "Carregando",
}: CalendarDatesLoadingProps) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue">
      <FontAwesomeIcon icon={faSpinner} className="animate-spin" aria-hidden />
      {label}
    </span>
  );
}

type CalendarDaysSkeletonProps = {
  leadingEmptyCells: number;
  daysInMonth: number;
  todayDayOfMonth: number | null;
};

export function CalendarDaysSkeleton({
  leadingEmptyCells,
  daysInMonth,
  todayDayOfMonth,
}: CalendarDaysSkeletonProps) {
  const cells: React.ReactNode[] = [];

  for (let i = 0; i < leadingEmptyCells; i++) {
    cells.push(
      <div key={`empty-${i}`} className="h-8 sm:h-9" aria-hidden />,
    );
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const isPast =
      todayDayOfMonth != null && day < todayDayOfMonth;
    const isToday = todayDayOfMonth === day;

    if (isPast) {
      cells.push(
        <div
          key={day}
          className="mx-auto flex h-8 w-8 items-center justify-center text-[11px] text-gray-200 sm:h-9 sm:w-9 sm:text-xs"
          aria-hidden
        >
          {day}
        </div>,
      );
      continue;
    }

    cells.push(
      <div
        key={day}
        className="flex h-8 items-center justify-center sm:h-9"
        aria-hidden
      >
        <Skeleton
          className={`h-8 w-8 rounded-full sm:h-9 sm:w-9 ${
            isToday ? "ring-2 ring-blue-200 ring-offset-1" : ""
          }`}
        />
      </div>,
    );
  }

  return (
    <>
      {cells}
      <div className="sr-only" aria-live="polite">
        Carregando dias disponíveis neste mês.
      </div>
    </>
  );
}