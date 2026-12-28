"use client";

import React from "react";
import LinkButton from "@/components/LinkButton";
import { clientCardClass } from "@/components/ClientPage";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { useHomeCalendar } from "./HomeCalendarProvider";
import { nearestDayAppointmentId } from "./utils";

type DashboardDayPatientsListProps = {
  className?: string;
};

export default function DashboardDayPatientsList({
  className = "",
}: DashboardDayPatientsListProps) {
  const { dayPatients, dayTitle, loadingDay, selectedDay } = useHomeCalendar();

  const highlightId = React.useMemo(
    () => nearestDayAppointmentId(dayPatients, selectedDay),
    [dayPatients, selectedDay],
  );

  return (
    <section
      className={`${clientCardClass} flex min-h-0 flex-col p-3.5 shadow-md-gray-light md:p-4 ${className}`.trim()}
      aria-busy={loadingDay}
      aria-label="Pacientes do dia"
    >
      <h3 className="shrink-0 text-sm font-bold text-gray-darkest capitalize md:text-base">
        Pacientes do dia ({dayTitle})
      </h3>

      <div className="mt-3 min-h-0 flex-1">
        {loadingDay ? (
          <p className="text-xs text-gray-500">Carregando…</p>
        ) : dayPatients.length === 0 ? (
          <p className="text-xs leading-relaxed text-gray-500 md:text-sm">
            Nenhum atendimento neste dia.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {dayPatients.map((item) => {
              const isNearest = item.id === highlightId;
              return (
                <li
                  key={item.id}
                  className={`flex items-baseline gap-2 rounded-md px-2.5 py-2 text-sm ${
                    isNearest ? "bg-blue-100" : ""
                  }`}
                >
                  <span className="shrink-0 font-semibold text-blue tabular-nums">
                    {item.startTime}
                  </span>
                  <span className="min-w-0 truncate font-medium text-gray-darkest">
                    {item.patientName}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-4 shrink-0 pt-1">
        <LinkButton
          href={RoutesUrls.SPECIALIST_SCHEDULE}
          text="Ver agenda completa →"
        />
      </div>
    </section>
  );
}