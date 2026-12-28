"use client";

import React from "react";
import { format, isSameDay, isSameMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { clientCardClass } from "@/components/ClientPage";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { useHomeCalendar } from "./HomeCalendarProvider";

const WEEKDAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export default function DashboardMonthCalendar() {
  const {
    today,
    visibleMonth,
    goPrevMonth,
    goNextMonth,
    selectedDay,
    handleSelectDay,
    monthMatrix,
    dayHasAppointment,
  } = useHomeCalendar();

  return (
    <section
      className={`${clientCardClass} hidden w-[17.5rem] shrink-0 grow-0 flex-col p-3.5 shadow-md-gray-light xl:flex md:p-4`}
      aria-label="Meu calendário"
    >
      <h3 className="mb-2 shrink-0 text-sm font-bold text-gray-darkest">
        Meu calendário
      </h3>

      <div className="mb-2 flex w-full shrink-0 items-center justify-between gap-2">
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-blue"
          aria-label="Mês anterior"
          onClick={goPrevMonth}
        >
          <FontAwesomeIcon icon={faChevronLeft} className="text-sm" />
        </button>
        <span className="min-w-0 flex-1 truncate text-center text-xs font-semibold capitalize text-gray-darkest md:text-sm">
          {format(visibleMonth, "MMMM yyyy", { locale: ptBR })}
        </span>
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-blue"
          aria-label="Próximo mês"
          onClick={goNextMonth}
        >
          <FontAwesomeIcon icon={faChevronRight} className="text-sm" />
        </button>
      </div>

      <div className="grid flex-1 grid-cols-7 content-start gap-0.5 text-center">
        {WEEKDAY_LABELS.map((label) => (
          <span
            key={label}
            className="py-1 text-[10px] font-semibold tracking-wide text-gray-500 uppercase"
          >
            {label}
          </span>
        ))}
        {monthMatrix.map((day) => {
          const inMonth = isSameMonth(day, visibleMonth);
          const selected = isSameDay(day, selectedDay);
          const isToday = isSameDay(day, today);
          const hasAppt = dayHasAppointment(day);

          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => handleSelectDay(day)}
              className={`relative flex aspect-square items-center justify-center rounded-full text-xs font-medium transition ${
                !inMonth
                  ? "text-gray-300"
                  : selected
                    ? "bg-blue font-bold text-white"
                    : isToday
                      ? "font-bold text-blue ring-1 ring-blue/40"
                      : "text-gray-darkest hover:bg-blue-100"
              }`}
              aria-label={format(day, "d 'de' MMMM", { locale: ptBR })}
              aria-pressed={selected}
            >
              {format(day, "d")}
              {hasAppt && inMonth && !selected ? (
                <span
                  className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-blue"
                  aria-hidden
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}