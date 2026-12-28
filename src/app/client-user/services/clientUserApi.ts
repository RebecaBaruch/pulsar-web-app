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
  extractBookingPaymentUrl,
  hasResolvablePaymentLink,
  isBookingAttemptFailed,
  isBookingAwaitingBackendConfirmation,
  isBookingGatewayChargeFailed,
  isBookingConfirmed,
  isBookingPaymentBeingPrepared,
  isBookingPaymentUrlReady,
  shouldSyncBookingPaymentWithGateway,
  nextPollDelayMs,
  nextPollDelayMsForConfirmation,
  nextPollDelayMsForPaymentUrl,
  readPendingBookingIdempotentContext,
  bookingAttemptFetchSignal,
  sleep,
} from "@/utils/bookingAttempt";
import type { LocalUser } from "../profile/profile-types";
import type { NextSessionCardProps } from "../sessions/components/NextSessionsList/NextSessionCard";
import type { HistorySessionCardProps } from "../sessions/components/HistorySessionsList/HistorySessionCard";
import type { PaymentMethod } from "../checkout/components/PaymentOptions";
import { buildPaymentSuccessRedirectUrlFromBrowser } from "@/lib/paymentReturn";
import type { ClientNotificationItem } from "./notificationMappers";
import {
  applyBookingAttemptPaymentState,
  applyBookingAttemptPaymentStateToHistory,
} from "./sessionMappers";
import {
  isBookingAttemptDismissedLocally,
  readPendingBookingAttemptId,
} from "@/utils/bookingAttempt";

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

/** Consulta sessões e cruza com tentativa de pagamento em andamento (sessionStorage). */
export async function fetchClientSessionsWithPaymentCheck(): Promise<SessionsListResponse> {
  const data = await fetchClientSessions();
  const attemptId = readPendingBookingAttemptId();
  if (!attemptId || isBookingAttemptDismissedLocally(attemptId)) {
    return data;
  }

  try {
    const attempt = await fetchBookingAttempt(attemptId);
    return {
      nextSessions: applyBookingAttemptPaymentState(
        data.nextSessions,
        attempt,
      ),
      historySessions: applyBookingAttemptPaymentStateToHistory(
        data.historySessions,
        attempt,
      ),
    };
  } catch {
    return data;
  }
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

function normalizeBookingAttempt(raw: unknown): BookingAttemptResponse {
  const record =
    raw && typeof raw === "object"
      ? (raw as Record<string, unknown>)
      : ({} as Record<string, unknown>);

  const str = (value: unknown) =>
    typeof value === "string" && value.trim() ? value.trim() : "";

  const sessionRaw = record.sessionId ?? record.session_id;
  const sessionId =
    typeof sessionRaw === "string" && sessionRaw.trim()
      ? sessionRaw.trim()
      : null;

  const attempt: BookingAttemptResponse = {
    bookingAttemptId: str(record.bookingAttemptId ?? record.booking_attempt_id),
    paymentId: str(record.paymentId ?? record.payment_id),
    sessionId,
    status: str(record.status) as BookingAttemptResponse["status"],
    paymentStatus: str(record.paymentStatus ?? record.payment_status),
    paymentUrl: extractBookingPaymentUrl(record as BookingAttemptResponse),
    expiresAt: str(record.expiresAt ?? record.expires_at),
  };

  return attempt;
}

export async function createBookingAttempt(
  body: CreateBookingAttemptRequest,
  idempotencyKey: string,
  options?: { signal?: AbortSignal },
): Promise<BookingAttemptResponse> {
  const res = await fetch("/api/booking-attempts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({
      ...body,
      paymentSuccessRedirectUrl:
        body.paymentSuccessRedirectUrl ??
        buildPaymentSuccessRedirectUrlFromBrowser(),
    }),
    signal: bookingAttemptFetchSignal(options?.signal),
  });

  if (!res.ok) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }

  return normalizeBookingAttempt(await res.json());
}

export async function fetchBookingAttempt(
  bookingAttemptId: string,
  options?: { signal?: AbortSignal },
): Promise<BookingAttemptResponse> {
  const res = await fetch(`/api/booking-attempts/${bookingAttemptId}`, {
    cache: "no-store",
    signal: bookingAttemptFetchSignal(options?.signal),
  });

  if (!res.ok) {
    throw new ClientUserApiError(await parseError(res), res.status);
  }

  return normalizeBookingAttempt(await res.json());
}

type BookingAttemptIdempotentContext = {
  idempotencyKey: string;
  body: CreateBookingAttemptRequest;
};

function resolveBookingAttemptIdempotentContext(
  explicit?: BookingAttemptIdempotentContext,
): BookingAttemptIdempotentContext | null {
  if (explicit?.idempotencyKey?.trim() && explicit.body?.specialistId) {
    return explicit;
  }
  return readPendingBookingIdempotentContext();
}

/** Reconsulta a tentativa via POST com a mesma Idempotency-Key (backend). */
export async function refreshBookingAttemptViaIdempotentPost(options?: {
  signal?: AbortSignal;
  idempotentContext?: BookingAttemptIdempotentContext;
}): Promise<BookingAttemptResponse | null> {
  const ctx = resolveBookingAttemptIdempotentContext(options?.idempotentContext);
  if (!ctx) return null;

  try {
    return await createBookingAttempt(ctx.body, ctx.idempotencyKey, {
      signal: options?.signal,
    });
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    return null;
  }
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
  pollDelayMs?: (attemptIndex: number) => number;
  /** Primeira leitura do loop (ex.: resposta já obtida do POST). */
  initialAttempt?: BookingAttemptResponse;
  beforeWait?: (
    attempt: BookingAttemptResponse,
    attemptIndex: number,
  ) => void | Promise<void | BookingAttemptResponse>;
};

export type EnsureBookingPaymentUrlOptions = PollBookingAttemptOptions;

const BOOKING_PAYMENT_URL_MAX_WAIT_MS = 3 * 60_000;
/** `CREATED` + `paymentUrl: null` por esse tempo → falha de integração no backend. */
const BOOKING_GATEWAY_LINK_STALL_MS = 90_000;

/**
 * `POST /api/payments/process` — fluxo legado (`POST /api/payments`) e re-sync
 * pós-pagamento. Não usar para obter `paymentUrl` de booking-attempts (o backend
 * preenche via job assíncrono; chamar aqui costuma retornar 500).
 */
export async function processBookingPayment(
  paymentId: string,
  options?: { signal?: AbortSignal },
): Promise<PaymentProcessedResponse | null> {
  if (!paymentId?.trim()) return null;

  try {
    const res = await fetch(`/api/payments/${paymentId}/process`, {
      method: "POST",
      signal: bookingAttemptFetchSignal(options?.signal),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as PaymentProcessedResponse;
    const paymentUrl = extractBookingPaymentUrl(data);
    if (!paymentUrl) return data;
    return { ...data, paymentUrl };
  } catch {
    return null;
  }
}

/** Pede ao backend reconsultar o Asaas (útil quando o webhook demora). */
export async function nudgeBookingPaymentProcessing(
  paymentId: string,
): Promise<void> {
  await processBookingPayment(paymentId);
}

/** Reconsulta o gateway e devolve a tentativa atualizada. */
export async function syncBookingAttemptPaymentState(
  attempt: BookingAttemptResponse,
  options?: { signal?: AbortSignal },
): Promise<BookingAttemptResponse> {
  if (
    !shouldSyncBookingPaymentWithGateway(attempt) ||
    !attempt.paymentId?.trim()
  ) {
    return attempt;
  }
  await nudgeBookingPaymentProcessing(attempt.paymentId);
  return fetchBookingAttempt(attempt.bookingAttemptId, options);
}

function isTransientBookingFetchError(error: unknown): boolean {
  if (error instanceof DOMException) {
    return error.name === "AbortError" || error.name === "TimeoutError";
  }
  return error instanceof TypeError;
}

async function pollBookingAttempt(
  bookingAttemptId: string,
  isDone: (attempt: BookingAttemptResponse) => boolean,
  options: PollBookingAttemptOptions = {},
): Promise<BookingAttemptResponse> {
  const startedAt = Date.now();
  const maxWaitMs = options.maxWaitMs ?? 15 * 60_000;
  let index = 0;
  let cachedAttempt = options.initialAttempt;
  let lastKnownAttempt: BookingAttemptResponse | null =
    options.initialAttempt ?? null;

  while (true) {
    let attempt: BookingAttemptResponse;
    try {
      attempt =
        cachedAttempt ??
        (await fetchBookingAttempt(bookingAttemptId, {
          signal: options.signal,
        }));
    } catch (error) {
      if (options.signal?.aborted) {
        throw error;
      }
      if (!isTransientBookingFetchError(error)) {
        throw error;
      }
      if (Date.now() - startedAt >= maxWaitMs) {
        throw new BookingAttemptFlowError(
          "O pagamento está demorando mais que o esperado. Você pode tentar novamente em instantes.",
          lastKnownAttempt ?? {
            bookingAttemptId,
            paymentId: "",
            sessionId: null,
            status: "PENDING_PAYMENT",
            paymentStatus: "CREATED",
            paymentUrl: null,
            expiresAt: "",
          },
        );
      }
      const delayMs = (options.pollDelayMs ?? nextPollDelayMs)(index);
      await sleep(delayMs, options.signal);
      index += 1;
      continue;
    }
    cachedAttempt = undefined;
    lastKnownAttempt = attempt;

    options.onUpdate?.(attempt);

    if (isBookingAttemptFailed(attempt)) {
      throw new BookingAttemptFlowError(
        attempt.status === "EXPIRED"
          ? "O prazo para pagamento expirou. Inicie um novo agendamento."
          : "Não foi possível concluir o pagamento. Tente novamente.",
        attempt,
      );
    }

    if (isBookingGatewayChargeFailed(attempt)) {
      throw new BookingAttemptFlowError(
        "Não foi possível gerar a cobrança no Asaas. Tente outro horário ou forma de pagamento.",
        attempt,
      );
    }

    if (isDone(attempt)) {
      return attempt;
    }

    if (
      isBookingPaymentBeingPrepared(attempt) &&
      Date.now() - startedAt >= BOOKING_GATEWAY_LINK_STALL_MS
    ) {
      throw new BookingAttemptFlowError(
        "O pagamento ainda está sendo preparado no servidor, mas o link do Asaas não chegou a tempo. O job do backend pode estar lento ou com falha — informe o time com o ID da tentativa.",
        attempt,
      );
    }

    if (Date.now() - startedAt >= maxWaitMs) {
      throw new BookingAttemptFlowError(
        "O pagamento está demorando mais que o esperado. Você pode tentar novamente em instantes.",
        attempt,
      );
    }

    const nudged = await options.beforeWait?.(attempt, index);
    if (nudged) {
      lastKnownAttempt = nudged;
      options.onUpdate?.(nudged);
      if (isDone(nudged)) {
        return nudged;
      }
    }

    const delayMs = (options.pollDelayMs ?? nextPollDelayMs)(index);
    await sleep(delayMs, options.signal);
    index += 1;
  }
}

/**
 * Aguarda `paymentUrl` após `POST /api/booking-attempts`.
 *
 * Contrato do backend:
 * - Job Asaas roda em background; resposta inicial pode ter `paymentUrl: null` + `CREATED`.
 * - Enquanto isso, consultar só `GET /api/booking-attempts/{id}` (backoff).
 * - Quando o job terminar: `paymentStatus: "PENDING"` e `paymentUrl` preenchido.
 * - Retry do mesmo checkout: mesma `Idempotency-Key` no POST (não gerar UUID nova a cada tentativa).
 *
 * Não usar `POST /api/payments` nem `/process` neste fluxo.
 */
export async function waitForBookingPaymentUrl(
  bookingAttemptId: string,
  options?: PollBookingAttemptOptions,
): Promise<BookingAttemptResponse> {
  return pollBookingAttempt(
    bookingAttemptId,
    (item) => hasResolvablePaymentLink(item),
    {
      maxWaitMs: BOOKING_PAYMENT_URL_MAX_WAIT_MS,
      ...options,
      pollDelayMs: options?.pollDelayMs ?? nextPollDelayMsForPaymentUrl,
    },
  );
}

/** Aguarda `paymentUrl` via `GET /booking-attempts/{id}` até o job Asaas preencher o link. */
export async function ensureBookingPaymentUrl(
  attempt: BookingAttemptResponse,
  options?: EnsureBookingPaymentUrlOptions,
): Promise<BookingAttemptResponse> {
  if (isBookingPaymentUrlReady(attempt)) {
    return attempt;
  }

  return waitForBookingPaymentUrl(attempt.bookingAttemptId, {
    ...options,
    initialAttempt: attempt,
  });
}

/** Aguarda confirmação do webhook (sessão criada). */
export async function waitForBookingConfirmation(
  bookingAttemptId: string,
  options?: PollBookingAttemptOptions,
): Promise<BookingAttemptResponse> {
  return pollBookingAttempt(
    bookingAttemptId,
    (attempt) => isBookingConfirmed(attempt),
    {
      ...options,
      pollDelayMs: options?.pollDelayMs ?? nextPollDelayMsForConfirmation,
      beforeWait: async (attempt, attemptIndex) => {
        await options?.beforeWait?.(attempt, attemptIndex);
        if (
          attemptIndex > 0 &&
          attemptIndex % 3 === 0 &&
          isBookingAwaitingBackendConfirmation(attempt) &&
          attempt.paymentId
        ) {
          await nudgeBookingPaymentProcessing(attempt.paymentId);
        }
      },
    },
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
