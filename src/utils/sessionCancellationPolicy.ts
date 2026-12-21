import { differenceInHours, parseISO } from "date-fns";

/**
 * Janela usada na UI de cancelamento (mesma referência do fluxo do especialista).
 * A elegibilidade final é definida pelo backend em `PATCH /api/sessions/{id}/cancel`.
 */
export const SESSION_CANCEL_REFUND_NOTICE_HOURS = 24;

export function getHoursUntilSessionStart(
  startTimeIso: string,
  now: Date = new Date(),
): number | null {
  const start = parseISO(startTimeIso);
  if (Number.isNaN(start.getTime())) return null;
  return differenceInHours(start, now);
}

/** Sessão ainda não começou e falta menos de 24 h para o início. */
export function isSessionWithinCancelNoticeWindow(
  startTimeIso: string,
  now: Date = new Date(),
): boolean {
  const hours = getHoursUntilSessionStart(startTimeIso, now);
  if (hours === null) return false;
  return hours >= 0 && hours < SESSION_CANCEL_REFUND_NOTICE_HOURS;
}