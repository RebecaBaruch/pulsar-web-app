import { format, isSameDay, startOfDay } from "date-fns";
import type { AppointmentData } from "@/app/specialist-user/schedule/types";
import { pickNextAppointment } from "@/app/specialist-user/services/specialistApi";

export function appointmentsForDay(
  appointments: AppointmentData[],
  day: Date,
): AppointmentData[] {
  const key = format(day, "yyyy-MM-dd");
  return appointments
    .filter((a) => a.date === key)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export function dayHasAppointment(
  appointments: AppointmentData[],
  day: Date,
): boolean {
  const key = format(day, "yyyy-MM-dd");
  return appointments.some((a) => a.date === key);
}

/** Destaque na lista “Pacientes do dia”: próxima sessão do dia selecionado. */
export function nearestDayAppointmentId(
  dayPatients: AppointmentData[],
  selectedDay: Date,
  now = new Date(),
): string | null {
  if (dayPatients.length === 0) return null;

  const todayStart = startOfDay(now);
  const selectedStart = startOfDay(selectedDay);

  if (selectedStart > todayStart) {
    return dayPatients[0].id;
  }

  if (!isSameDay(selectedDay, now)) {
    return null;
  }

  const next = pickNextAppointment(dayPatients, now);
  if (next) return next.id;

  return dayPatients[dayPatients.length - 1]?.id ?? null;
}