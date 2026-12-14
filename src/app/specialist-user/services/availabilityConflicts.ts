import { format, parseISO } from "date-fns";
import type { ConflictingAppointment } from "../availability/components/ConflictModal";
import type { AppointmentData } from "../schedule/types";

const JS_DAY_TO_BACKEND = [
  "SUNDAY",
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
] as const;

function appointmentStart(appointment: AppointmentData): Date {
  const time =
    appointment.startTime.length === 5
      ? `${appointment.startTime}:00`
      : appointment.startTime;
  return new Date(`${appointment.date}T${time}`);
}

function appointmentEnd(appointment: AppointmentData, start: Date): Date {
  const durationMs = Math.max(15, appointment.durationMinutes ?? 50) * 60_000;
  return new Date(start.getTime() + durationMs);
}

function toConflictRow(appointment: AppointmentData): ConflictingAppointment {
  const start = appointmentStart(appointment);
  return {
    id: appointment.id,
    patientName: appointment.patientName,
    date: Number.isNaN(start.getTime())
      ? appointment.date
      : format(start, "dd/MM/yyyy"),
    time: appointment.startTime.slice(0, 5),
  };
}

export function conflictsInDateTimeRange(
  appointments: AppointmentData[],
  rangeStart: Date,
  rangeEnd: Date,
): ConflictingAppointment[] {
  const now = Date.now();
  return appointments
    .filter((appointment) => {
      const start = appointmentStart(appointment);
      const end = appointmentEnd(appointment, start);
      if (Number.isNaN(start.getTime())) return false;
      if (start.getTime() < now) return false;
      return start < rangeEnd && end > rangeStart;
    })
    .map(toConflictRow);
}

export function conflictsOnWeekday(
  appointments: AppointmentData[],
  dayOfWeek: string,
): ConflictingAppointment[] {
  const now = Date.now();
  return appointments
    .filter((appointment) => {
      const start = appointmentStart(appointment);
      if (Number.isNaN(start.getTime()) || start.getTime() < now) return false;
      return JS_DAY_TO_BACKEND[start.getDay()] === dayOfWeek;
    })
    .map(toConflictRow);
}

export function conflictsForTimeRangeOnWeekday(
  appointments: AppointmentData[],
  dayOfWeek: string,
  startTime: string,
  endTime: string,
): ConflictingAppointment[] {
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  const startMinutes = sh * 60 + (sm || 0);
  const endMinutes = eh * 60 + (em || 0);
  const now = Date.now();

  return appointments
    .filter((appointment) => {
      const start = appointmentStart(appointment);
      if (Number.isNaN(start.getTime()) || start.getTime() < now) return false;
      if (JS_DAY_TO_BACKEND[start.getDay()] !== dayOfWeek) return false;
      const [ah, am] = appointment.startTime.split(":").map(Number);
      const aptStart = ah * 60 + (am || 0);
      const aptEnd = aptStart + Math.max(15, appointment.durationMinutes ?? 50);
      return aptStart < endMinutes && aptEnd > startMinutes;
    })
    .map(toConflictRow);
}

export function parseBlockRange(startsAt: string, endsAt: string) {
  return {
    start: parseISO(startsAt),
    end: parseISO(endsAt),
  };
}