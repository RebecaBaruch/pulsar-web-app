"use client";

import React from "react";
import Home from "../view/index.view";
import HomeSkeleton from "../components/HomeSkeleton";
import {
  fetchSpecialistCalendar,
  fetchSpecialistDashboard,
  mapAppointmentToNextSession,
  pickNextAppointment,
  type SpecialistNextSession,
} from "../../services/specialistApi";
import type { AppointmentData } from "../../schedule/types";
import type { TodayAgendaData } from "../components/TodayAgenda";
import type { WeeklyOverviewData } from "../components/WeeklyOverview";
import { useAuth } from "@/auth/useAuth";
import { getFirstName, getTimeGreeting } from "@/utils/timeGreeting";

const emptyToday: TodayAgendaData = {
  completed: 0,
  remaining: 0,
  total: 0,
  progressPercentage: 0,
};

const emptyWeekly: WeeklyOverviewData = {
  completed: 0,
  total: 0,
  completedPercentage: 0,
};

export default function HomeController() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);
  const [retryKey, setRetryKey] = React.useState(0);
  const [todayAgendaData, setTodayAgendaData] =
    React.useState<TodayAgendaData>(emptyToday);
  const [weeklyOverviewData, setWeeklyOverviewData] =
    React.useState<WeeklyOverviewData>(emptyWeekly);
  const [nextSession, setNextSession] =
    React.useState<SpecialistNextSession | null>(null);
  const [calendarAppointments, setCalendarAppointments] = React.useState<
    AppointmentData[]
  >([]);

  React.useEffect(() => {
    let cancelled = false;

    (async () => {
      setIsLoading(true);
      setLoadError(false);
      try {
        const [dashboard, appointments] = await Promise.all([
          fetchSpecialistDashboard(),
          fetchSpecialistCalendar({
            viewMode: "semana",
            referenceDate: new Date(),
          }),
        ]);
        if (cancelled) return;
        setTodayAgendaData(dashboard.today);
        setWeeklyOverviewData(dashboard.weekly);
        setCalendarAppointments(appointments);
        const next = pickNextAppointment(appointments);
        setNextSession(next ? mapAppointmentToNextSession(next) : null);
      } catch {
        if (!cancelled) {
          setLoadError(true);
          setTodayAgendaData(emptyToday);
          setWeeklyOverviewData(emptyWeekly);
          setNextSession(null);
          setCalendarAppointments([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  const greeting = getTimeGreeting();
  const firstName = getFirstName(user?.name);

  if (isLoading) {
    return <HomeSkeleton />;
  }

  return (
    <Home
      greeting={greeting}
      userFirstName={firstName}
      todayAgendaData={todayAgendaData}
      weeklyOverviewData={weeklyOverviewData}
      nextSession={nextSession}
      calendarAppointments={calendarAppointments}
      loadError={loadError}
      onRetry={() => setRetryKey((key) => key + 1)}
    />
  );
}
