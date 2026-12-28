"use client";

import React from "react";
import {
  addMonths,
  format,
  isSameDay,
  isSameMonth,
  subMonths,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import type { AppointmentData } from "@/app/specialist-user/schedule/types";
import { fetchSpecialistCalendar } from "@/app/specialist-user/services/specialistApi";
import { getMonthMatrix } from "@/app/specialist-user/schedule/utils/mobileCalendar";
import { appointmentsForDay, dayHasAppointment as hasDayAppt } from "./utils";

type HomeCalendarContextValue = {
  today: Date;
  visibleMonth: Date;
  setVisibleMonth: React.Dispatch<React.SetStateAction<Date>>;
  goPrevMonth: () => void;
  goNextMonth: () => void;
  selectedDay: Date;
  handleSelectDay: (day: Date) => void;
  monthMatrix: Date[];
  appointments: AppointmentData[];
  dayPatients: AppointmentData[];
  dayTitle: string;
  loadingDay: boolean;
  dayHasAppointment: (day: Date) => boolean;
};

const HomeCalendarContext = React.createContext<HomeCalendarContextValue | null>(
  null,
);

export function useHomeCalendar() {
  const ctx = React.useContext(HomeCalendarContext);
  if (!ctx) {
    throw new Error("useHomeCalendar must be used within HomeCalendarProvider");
  }
  return ctx;
}

type HomeCalendarProviderProps = {
  initialAppointments: AppointmentData[];
  children: React.ReactNode;
};

export function HomeCalendarProvider({
  initialAppointments,
  children,
}: HomeCalendarProviderProps) {
  const today = React.useMemo(() => new Date(), []);
  const [visibleMonth, setVisibleMonth] = React.useState(() =>
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDay, setSelectedDay] = React.useState(today);
  const [appointments, setAppointments] =
    React.useState<AppointmentData[]>(initialAppointments);
  const [loadingDay, setLoadingDay] = React.useState(false);

  React.useEffect(() => {
    setAppointments(initialAppointments);
  }, [initialAppointments]);

  const monthMatrix = React.useMemo(
    () => getMonthMatrix(visibleMonth),
    [visibleMonth],
  );

  const dayPatients = React.useMemo(
    () => appointmentsForDay(appointments, selectedDay),
    [appointments, selectedDay],
  );

  const dayTitle = format(selectedDay, "d 'de' MMM", { locale: ptBR });

  const ensureDayLoaded = React.useCallback(
    async (day: Date) => {
      if (appointmentsForDay(appointments, day).length > 0) return;
      if (isSameDay(day, today) && initialAppointments.length > 0) return;

      setLoadingDay(true);
      try {
        const fetched = await fetchSpecialistCalendar({
          viewMode: "dia",
          referenceDate: day,
        });
        setAppointments((prev) => {
          const byId = new Map(prev.map((a) => [a.id, a]));
          for (const item of fetched) {
            byId.set(item.id, item);
          }
          return Array.from(byId.values());
        });
      } catch {
        // Mantém lista atual em falha silenciosa
      } finally {
        setLoadingDay(false);
      }
    },
    [appointments, initialAppointments.length, today],
  );

  const handleSelectDay = React.useCallback(
    (day: Date) => {
      setSelectedDay(day);
      if (!isSameMonth(day, visibleMonth)) {
        setVisibleMonth(new Date(day.getFullYear(), day.getMonth(), 1));
      }
      void ensureDayLoaded(day);
    },
    [ensureDayLoaded, visibleMonth],
  );

  const value = React.useMemo<HomeCalendarContextValue>(
    () => ({
      today,
      visibleMonth,
      setVisibleMonth,
      goPrevMonth: () => setVisibleMonth((m) => subMonths(m, 1)),
      goNextMonth: () => setVisibleMonth((m) => addMonths(m, 1)),
      selectedDay,
      handleSelectDay,
      monthMatrix,
      appointments,
      dayPatients,
      dayTitle,
      loadingDay,
      dayHasAppointment: (day) => hasDayAppt(appointments, day),
    }),
    [
      appointments,
      dayPatients,
      dayTitle,
      handleSelectDay,
      loadingDay,
      monthMatrix,
      selectedDay,
      today,
      visibleMonth,
    ],
  );

  return (
    <HomeCalendarContext.Provider value={value}>
      {children}
    </HomeCalendarContext.Provider>
  );
}