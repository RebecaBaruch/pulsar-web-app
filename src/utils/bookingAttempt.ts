import type { BookingAttemptResponse } from "@/types/backend";

export const PENDING_BOOKING_ATTEMPT_STORAGE_KEY =
  "pulsar_pending_booking_attempt_id";

export const PENDING_BOOKING_SNAPSHOT_STORAGE_KEY =
  "pulsar_pending_booking_snapshot";

/** Dados de exibição salvos no checkout — a API da tentativa não traz especialista/data. */
export type PendingBookingSnapshot = {
  specialistName: string;
  specialistRole: string;
  specialistPhotoUrl: string;
  appointmentDate: string;
  appointmentTime: string;
  timeZone: string;
};

export function isBookingAttemptFailed(
  attempt: BookingAttemptResponse,
): boolean {
  return attempt.status === "EXPIRED" || attempt.status === "CANCELLED";
}

export function isBookingPaymentUrlReady(
  attempt: BookingAttemptResponse,
): boolean {
  return Boolean(attempt.paymentUrl?.trim());
}

/** Tentativa ativa aguardando pagamento (antes da sessão existir). */
export function isBookingAwaitingGatewayPayment(
  attempt: BookingAttemptResponse,
): boolean {
  if (isBookingAttemptFailed(attempt) || isBookingConfirmed(attempt)) {
    return false;
  }
  if (attempt.paymentStatus === "PAID") {
    return false;
  }
  return attempt.status === "PENDING_PAYMENT";
}

/** Backend ainda está gerando a cobrança no Asaas (`paymentUrl` pode vir depois). */
export function isBookingPaymentBeingPrepared(
  attempt: BookingAttemptResponse,
): boolean {
  return (
    isBookingAwaitingGatewayPayment(attempt) &&
    attempt.paymentStatus === "CREATED"
  );
}

/** Redireciona o navegador para o checkout do Asaas quando houver URL. */
export function redirectToBookingPaymentUrl(
  paymentUrl: string | null | undefined,
): boolean {
  const url = paymentUrl?.trim();
  if (!url) return false;
  window.location.href = url;
  return true;
}

export function isBookingConfirmed(
  attempt: BookingAttemptResponse,
): boolean {
  return (
    attempt.status === "CONSUMED" &&
    attempt.paymentStatus === "PAID" &&
    Boolean(attempt.sessionId)
  );
}

export function savePendingBookingAttemptId(bookingAttemptId: string): void {
  try {
    sessionStorage.setItem(
      PENDING_BOOKING_ATTEMPT_STORAGE_KEY,
      bookingAttemptId,
    );
  } catch {
    /* ignore */
  }
}

export function readPendingBookingAttemptId(): string | null {
  try {
    return sessionStorage.getItem(PENDING_BOOKING_ATTEMPT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearPendingBookingAttemptId(): void {
  try {
    sessionStorage.removeItem(PENDING_BOOKING_ATTEMPT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function savePendingBookingSnapshot(snapshot: PendingBookingSnapshot): void {
  try {
    sessionStorage.setItem(
      PENDING_BOOKING_SNAPSHOT_STORAGE_KEY,
      JSON.stringify(snapshot),
    );
  } catch {
    /* ignore */
  }
}

export function readPendingBookingSnapshot(): PendingBookingSnapshot | null {
  try {
    const raw = sessionStorage.getItem(PENDING_BOOKING_SNAPSHOT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PendingBookingSnapshot;
  } catch {
    return null;
  }
}

export function clearPendingBookingSnapshot(): void {
  try {
    sessionStorage.removeItem(PENDING_BOOKING_SNAPSHOT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function clearPendingBookingStorage(): void {
  clearPendingBookingAttemptId();
  clearPendingBookingSnapshot();
}

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

/** Intervalo entre consultas com backoff leve (2s → até 8s). */
export function nextPollDelayMs(attemptIndex: number): number {
  return Math.min(8000, 2000 + attemptIndex * 1000);
}