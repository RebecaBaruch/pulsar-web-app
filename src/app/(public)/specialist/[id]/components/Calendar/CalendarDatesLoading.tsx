import React from "react";
import { Skeleton } from "@/components/Skeleton";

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
    const isPast = todayDayOfMonth != null && day < todayDayOfMonth;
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
      <span className="sr-only">Atualizando disponibilidade do mês</span>
    </>
  );
}