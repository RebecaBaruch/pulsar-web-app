"use client";

import React from "react";
import SpecialistNextSessionCard from "../components/SpecialistNextSessionCard";
import Tapume, { TAPUME_ERROR_DESCRIPTION } from "@/components/Tapume";
import { TodayAgenda, TodayAgendaData } from "../components/TodayAgenda";
import EmptyNextSessionCard from "../components/EmptyNextSessionCard";
import { WeeklyOverview, WeeklyOverviewData } from "../components/WeeklyOverview";
import DashboardHero from "../components/DashboardHero";
import { HomeCalendarProvider } from "../components/HomeCalendar/HomeCalendarProvider";
import DashboardMonthCalendar from "../components/HomeCalendar/DashboardMonthCalendar";
import DashboardDayPatientsList from "../components/HomeCalendar/DashboardDayPatientsList";
import type { SpecialistNextSession } from "../../services/specialistApi";
import type { AppointmentData } from "../../schedule/types";

export type HomeViewProps = {
  greeting: string;
  userFirstName: string;
  todayAgendaData: TodayAgendaData;
  weeklyOverviewData: WeeklyOverviewData;
  nextSession: SpecialistNextSession | null;
  calendarAppointments: AppointmentData[];
  loadError?: boolean;
  onRetry?: () => void;
};

export default function HomeView({
  greeting,
  userFirstName,
  todayAgendaData,
  weeklyOverviewData,
  nextSession,
  calendarAppointments,
  loadError = false,
  onRetry,
}: HomeViewProps) {
  const calendarEnabled = !loadError;

  return (
    <HomeCalendarProvider initialAppointments={calendarAppointments}>
      <div className="flex flex-col gap-3 xl:flex-row xl:items-stretch xl:gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <DashboardHero greeting={greeting} userFirstName={userFirstName} />

          {loadError ? (
            <Tapume
              variant="error"
              title="Não foi possível carregar o resumo da agenda"
              description={TAPUME_ERROR_DESCRIPTION}
              action={
                onRetry
                  ? { label: "Tentar novamente", onClick: onRetry }
                  : undefined
              }
            />
          ) : (
            <>
              {nextSession ? (
                <SpecialistNextSessionCard session={nextSession} />
              ) : (
                <EmptyNextSessionCard />
              )}

              <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-2">
                <TodayAgenda data={todayAgendaData} />
                <WeeklyOverview data={weeklyOverviewData} />
              </div>
            </>
          )}
        </div>

        {calendarEnabled ? (
          <aside
            className="hidden min-h-0 w-[17.5rem] shrink-0 flex-col gap-3 xl:flex"
            aria-label="Calendário e pacientes do dia"
          >
            <DashboardMonthCalendar />
            <DashboardDayPatientsList className="min-h-0 flex-1" />
          </aside>
        ) : null}
      </div>
    </HomeCalendarProvider>
  );
}