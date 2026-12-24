import type {
  BackendSpecialistDetails,
  BookingAttemptResponse,
  CreateBookingAttemptRequest,
  CreatePaymentRequest,
  CreatePaymentResponse,
  CreateReviewRequest,
  CreateReviewResponse,
  PaymentProcessedResponse,
  ScheduleSessionRequest,
  ScheduleSessionResponse,
} from "@/types/backend";
import {
  isBookingAttemptFailed,
  isBookingConfirmed,
  isBookingPaymentUrlReady,
  nextPollDelayMs,
  sleep,
} from "@/utils/bookingAttempt";
import type { LocalUser } from "../profile/profile-types";
import type { NextSessionCardProps } from "../sessions/components/NextSessionsList/NextSessionCard";
import type { HistorySessionCardProps } from "../sessions/components/HistorySessionsList/HistorySessionCard";
import type { PaymentMethod } from "../checkout/components/PaymentOptions";
import type { ClientNotificationItem } from "./notificationMappers";

type MeResponse = {
  user: LocalUser;
};

type SessionsListResponse = {
  nextSessions: NextSessionCardProps[];
  historySessions: HistorySessionCardProps[];
};

type ClientNotificationsResponse = {
  notifications: ClientNotificationItem[];
  unreadCount: number;
};

export class ClientUserApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ClientUserApiError";
    this.status = status;
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data?.error ?? data?.message ?? res.statusText;
  } catch {
    return res.statusText;
  }
}

export async function fetchClientProfile(): Promise<LocalUser | null> {
  const res = await fetch("/api/me", { cache: "no-store" });
  if (!res.ok) return null;
  const data = (await res.json()) as MeResponse;
  return data.user ?? null;
}

export async function patchClientProfile(form: LocalUser): Promise<LocalUser> {
  const res = await fetch("/api/me", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(form),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  const data = (await res.json()) as MeResponse;
  return data.user;
}

export async function fetchClientNotifications(): Promise<ClientNotificationsResponse> {
  const res = await fetch("/api/clients/me/notifications", { cache: "no-store" });
  if (!res.ok) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }
  return res.json();
}

export async function markClientNotificationRead(
  notificationId: string,
): Promise<void> {
  const res = await fetch(`/api/notifications/${notificationId}/read`, {
    method: "PATCH",
  });
  if (!res.ok && res.status !== 204) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }
}

export async function markAllClientNotificationsRead(): Promise<void> {
  const res = await fetch("/api/notifications/read-all", { method: "PATCH" });
  if (!res.ok && res.status !== 204) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }
}

export async function fetchClientSessions(): Promise<SessionsListResponse> {
  const res = await fetch("/api/clients/me/sessions", { cache: "no-store" });
  if (!res.ok) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }
  return res.json();
}

export async function scheduleSession(
  body: Omit<ScheduleSessionRequest, "clientId">,
): Promise<ScheduleSessionResponse> {
  const res = await fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

export async function submitSpecialistReview(
  body: CreateReviewRequest,
): Promise<CreateReviewResponse> {
  const res = await fetch("/api/reviews", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }
  return res.json();
}

export async function fetchSpecialistDetails(
  specialistId: string,
): Promise<BackendSpecialistDetails | null> {
  const res = await fetch(`/api/specialists/${specialistId}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

function toBackendPaymentMethod(method: PaymentMethod): CreatePaymentRequest["paymentMethod"] {
  switch (method) {
    case "pix":
      return "PIX";
    case "boleto":
      return "BOLETO";
    case "card":
    default:
      return "CREDIT_CARD";
  }
}

export async function createBookingAttempt(
  body: CreateBookingAttemptRequest,
  idempotencyKey: string,
): Promise<BookingAttemptResponse> {
  const res = await fetch("/api/booking-attempts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }

  return res.json();
}

export async function fetchBookingAttempt(
  bookingAttemptId: string,
): Promise<BookingAttemptResponse> {
  const res = await fetch(`/api/booking-attempts/${bookingAttemptId}`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }

  return res.json();
}

export class BookingAttemptFlowError extends Error {
  readonly attempt: BookingAttemptResponse;

  constructor(message: string, attempt: BookingAttemptResponse) {
    super(message);
    this.name = "BookingAttemptFlowError";
    this.attempt = attempt;
  }
}

type PollBookingAttemptOptions = {
  signal?: AbortSignal;
  onUpdate?: (attempt: BookingAttemptResponse) => void;
  maxWaitMs?: number;
};

async function pollBookingAttempt(
  bookingAttemptId: string,
  isDone: (attempt: BookingAttemptResponse) => boolean,
  options: PollBookingAttemptOptions = {},
): Promise<BookingAttemptResponse> {
  const startedAt = Date.now();
  const maxWaitMs = options.maxWaitMs ?? 15 * 60_000;
  let index = 0;

  while (true) {
    const attempt = await fetchBookingAttempt(bookingAttemptId);
    options.onUpdate?.(attempt);

    if (isBookingAttemptFailed(attempt)) {
      throw new BookingAttemptFlowError(
        attempt.status === "EXPIRED"
          ? "O prazo para pagamento expirou. Inicie um novo agendamento."
          : "Não foi possível concluir o pagamento. Tente novamente.",
        attempt,
      );
    }

    if (isDone(attempt)) {
      return attempt;
    }

    if (Date.now() - startedAt >= maxWaitMs) {
      throw new BookingAttemptFlowError(
        "O pagamento está demorando mais que o esperado. Você pode tentar novamente em instantes.",
        attempt,
      );
    }

    await sleep(nextPollDelayMs(index), options.signal);
    index += 1;
  }
}

/** Aguarda o link do Asaas (paymentUrl) após `POST /api/booking-attempts`. */
export async function waitForBookingPaymentUrl(
  bookingAttemptId: string,
  options?: PollBookingAttemptOptions,
): Promise<BookingAttemptResponse> {
  return pollBookingAttempt(
    bookingAttemptId,
    (attempt) => isBookingPaymentUrlReady(attempt),
    options,
  );
}

/** Aguarda confirmação do webhook (sessão criada). */
export async function waitForBookingConfirmation(
  bookingAttemptId: string,
  options?: PollBookingAttemptOptions,
): Promise<BookingAttemptResponse> {
  return pollBookingAttempt(
    bookingAttemptId,
    (attempt) => isBookingConfirmed(attempt),
    options,
  );
}

export async function createAndProcessPayment(input: {
  sessionId: string;
  specialistId: string;
  paymentMethod: PaymentMethod;
}): Promise<PaymentProcessedResponse> {
  const createRes = await fetch("/api/payments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: input.sessionId,
      specialistId: input.specialistId,
      paymentMethod: toBackendPaymentMethod(input.paymentMethod),
    }),
  });

  if (!createRes.ok) {
    throw new ClientUserApiError(await parseError(createRes), createRes.status);
  }

  const created = (await createRes.json()) as CreatePaymentResponse &
    PaymentProcessedResponse;

  if (created.paymentUrl) {
    return {
      paymentId: created.paymentId,
      paymentUrl: created.paymentUrl,
    };
  }

  const paymentId = created.paymentId;
  if (!paymentId) {
    throw new ClientUserApiError("Resposta de pagamento inválida", 502);
  }

  const processRes = await fetch(`/api/payments/${paymentId}/process`, {
    method: "POST",
  });

  if (!processRes.ok) {
    throw new ClientUserApiError(await parseError(processRes), processRes.status);
  }

  return processRes.json();
}

export async function cancelClientSession(sessionId: string): Promise<void> {
  const res = await fetch(`/api/sessions/${sessionId}/cancel`, {
    method: "PATCH",
  });
  if (!res.ok) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }
}

export async function redeemPartnerBenefitCode(code: string): Promise<void> {
  const res = await fetch("/api/partners/redeem-code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!res.ok) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }
}
