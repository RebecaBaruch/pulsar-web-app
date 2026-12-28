import type {
  BookingAttemptResponse,
  CreateBookingAttemptRequest,
} from "@/types/backend";
import { augmentAsaasInvoicePaymentUrl } from "@/lib/paymentReturn";

export const PENDING_BOOKING_ATTEMPT_STORAGE_KEY =
  "pulsar_pending_booking_attempt_id";

export const PENDING_BOOKING_SNAPSHOT_STORAGE_KEY =
  "pulsar_pending_booking_snapshot";

const DISMISSED_BOOKING_ATTEMPT_IDS_KEY =
  "pulsar_dismissed_booking_attempt_ids";

/** Dados de exibição salvos no checkout — a API da tentativa não traz especialista/data. */
export type PendingBookingSnapshot = {
  specialistId: string;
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

/** Cobrança no gateway falhou (diferente de tentativa expirada). */
export function isBookingGatewayChargeFailed(
  attempt: BookingAttemptResponse,
): boolean {
  const ps = attempt.paymentStatus?.toUpperCase?.() ?? "";
  return ps === "FAILED" || ps === "CANCELLED";
}

const PAYMENT_URL_KEY =
  /^(payment[_-]?url|checkout[_-]?url|invoice[_-]?url|bank[_-]?slip[_-]?url|gateway[_-]?checkout[_-]?url|external[_-]?payment[_-]?url|link)$/i;

function readStringField(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  return url.length > 0 ? url : null;
}

function readUrlField(record: Record<string, unknown>): string | null {
  const direct =
    record.paymentUrl ??
    record.payment_url ??
    record.checkoutUrl ??
    record.checkout_url ??
    record.invoiceUrl ??
    record.invoice_url ??
    record.bankSlipUrl ??
    record.bank_slip_url ??
    record.gatewayCheckoutUrl ??
    record.gateway_checkout_url;

  const fromDirect = readStringField(direct);
  if (fromDirect) return fromDirect;

  for (const [key, value] of Object.entries(record)) {
    if (PAYMENT_URL_KEY.test(key)) {
      const candidate = readStringField(value);
      if (candidate) return candidate;
    }
  }

  return null;
}

function deepFindHttpUrl(value: unknown, depth = 0): string | null {
  if (depth > 6) return null;

  if (typeof value === "string") {
    const trimmed = value.trim();
    const match = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
    if (match?.[0]) return match[0];
    return coerceHttpPaymentUrl(trimmed);
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = deepFindHttpUrl(item, depth + 1);
      if (found) return found;
    }
    return null;
  }

  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const [key, nested] of Object.entries(obj)) {
      if (/^paymentid$|^bookingattemptid$/i.test(key.replace(/[_-]/g, ""))) {
        continue;
      }
      const fromKnown = PAYMENT_URL_KEY.test(key) ? readStringField(nested) : null;
      if (fromKnown) return fromKnown;
      const found = deepFindHttpUrl(nested, depth + 1);
      if (found) return found;
    }
  }

  return null;
}

export function normalizePaymentUrlString(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return coerceHttpPaymentUrl(trimmed) ?? (/^https?:\/\//i.test(trimmed) ? trimmed : null);
}

/** Normaliza URLs do Asaas (com ou sem protocolo). */
export function coerceHttpPaymentUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed) || trimmed.includes("asaas")) {
    return `https://${trimmed.replace(/^\/+/, "")}`;
  }
  return null;
}

function coerceUrlCandidate(raw: string | null): string | null {
  if (!raw) return null;
  return normalizePaymentUrlString(raw);
}

export function extractBookingPaymentUrl(
  attempt: BookingAttemptResponse | Record<string, unknown>,
): string | null {
  const record = attempt as Record<string, unknown>;

  // OpenAPI: `paymentUrl` no nível raiz — prioridade sobre objetos aninhados.
  const direct = coerceUrlCandidate(readUrlField(record));
  if (direct) return direct;

  const nested = record.data ?? record.attempt ?? record.bookingAttempt;
  if (nested && typeof nested === "object") {
    const fromNested = coerceUrlCandidate(
      readUrlField(nested as Record<string, unknown>),
    );
    if (fromNested) return fromNested;
  }

  const payment = record.payment;
  if (payment && typeof payment === "object") {
    const fromPayment = coerceUrlCandidate(
      readUrlField(payment as Record<string, unknown>),
    );
    if (fromPayment) return fromPayment;
  }

  return deepFindHttpUrl(record);
}

/** Link do gateway pronto para redirect (usa `paymentUrl` normalizado ou JSON bruto). */
export function hasResolvablePaymentLink(
  attempt: BookingAttemptResponse | Record<string, unknown>,
): boolean {
  return Boolean(extractBookingPaymentUrl(attempt));
}

export function isBookingPaymentUrlReady(
  attempt: BookingAttemptResponse,
): boolean {
  return hasResolvablePaymentLink(attempt);
}

/**
 * Usuário ainda precisa concluir o pagamento no checkout do Asaas
 * (cobrança criada, mas não enviada ao gateway).
 */
export function isBookingAwaitingGatewayPayment(
  attempt: BookingAttemptResponse,
): boolean {
  if (isBookingAttemptFailed(attempt) || isBookingConfirmed(attempt)) {
    return false;
  }
  if (attempt.status !== "PENDING_PAYMENT") {
    return false;
  }
  // Cobrança quitada no gateway — não reabrir o Asaas.
  if (attempt.paymentStatus === "PAID") {
    return false;
  }
  return true;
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
  const url = coerceHttpPaymentUrl(paymentUrl ?? "");
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (!/^https?:$/i.test(parsed.protocol)) return false;
    window.location.assign(augmentAsaasInvoicePaymentUrl(parsed.href));
    return true;
  } catch {
    return false;
  }
}

export const PENDING_BOOKING_IDEMPOTENCY_KEY_STORAGE_KEY =
  "pulsar_pending_booking_idempotency_key";

export const PENDING_BOOKING_REQUEST_STORAGE_KEY =
  "pulsar_pending_booking_request";

export function savePendingBookingIdempotentContext(
  idempotencyKey: string,
  body: CreateBookingAttemptRequest,
): void {
  try {
    sessionStorage.setItem(PENDING_BOOKING_IDEMPOTENCY_KEY_STORAGE_KEY, idempotencyKey);
    sessionStorage.setItem(
      PENDING_BOOKING_REQUEST_STORAGE_KEY,
      JSON.stringify(body),
    );
  } catch {
    /* ignore */
  }
}

export function bookingAttemptRequestEquals(
  a: CreateBookingAttemptRequest,
  b: CreateBookingAttemptRequest,
): boolean {
  return (
    a.specialistId === b.specialistId &&
    a.startAt === b.startAt &&
    a.endAt === b.endAt &&
    a.paymentMethod === b.paymentMethod
  );
}

/** Retry do mesmo checkout: mesma chave; novo agendamento → chave nova no ref. */
export function resolveCheckoutIdempotencyKey(
  body: CreateBookingAttemptRequest,
  fallbackKey: string,
): string {
  const ctx = readPendingBookingIdempotentContext();
  if (ctx && bookingAttemptRequestEquals(ctx.body, body)) {
    return ctx.idempotencyKey;
  }
  return fallbackKey;
}

export function readPendingBookingIdempotentContext(): {
  idempotencyKey: string;
  body: CreateBookingAttemptRequest;
} | null {
  try {
    const idempotencyKey = sessionStorage.getItem(
      PENDING_BOOKING_IDEMPOTENCY_KEY_STORAGE_KEY,
    );
    const rawBody = sessionStorage.getItem(PENDING_BOOKING_REQUEST_STORAGE_KEY);
    if (!idempotencyKey?.trim() || !rawBody) return null;
    const body = JSON.parse(rawBody) as CreateBookingAttemptRequest;
    if (!body?.specialistId || !body?.startAt || !body?.endAt) return null;
    return { idempotencyKey: idempotencyKey.trim(), body };
  } catch {
    return null;
  }
}

export function clearPendingBookingIdempotentContext(): void {
  try {
    sessionStorage.removeItem(PENDING_BOOKING_IDEMPOTENCY_KEY_STORAGE_KEY);
    sessionStorage.removeItem(PENDING_BOOKING_REQUEST_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function isBookingConfirmed(
  attempt: BookingAttemptResponse,
): boolean {
  if (isBookingAttemptFailed(attempt)) return false;

  if (attempt.sessionId) {
    return (
      attempt.paymentStatus === "PAID" || attempt.status === "CONSUMED"
    );
  }

  return attempt.status === "CONSUMED" && attempt.paymentStatus === "PAID";
}

/**
 * Pagamento já aprovado no gateway; aguardando backend/webhook criar a sessão.
 * `PENDING` no Asaas costuma ser cobrança em aberto (PIX/boleto), não confirmação.
 */
export function isBookingAwaitingBackendConfirmation(
  attempt: BookingAttemptResponse,
): boolean {
  if (isBookingAttemptFailed(attempt) || isBookingConfirmed(attempt)) {
    return false;
  }
  return attempt.paymentStatus === "PAID";
}

/**
 * Cobrança já existe no gateway; vale pedir ao backend reconsultar o Asaas
 * (ex.: cliente pagou, mas o webhook ainda não atualizou `paymentStatus`).
 */
export function shouldSyncBookingPaymentWithGateway(
  attempt: BookingAttemptResponse,
): boolean {
  if (isBookingAttemptFailed(attempt) || isBookingConfirmed(attempt)) {
    return false;
  }
  if (attempt.status !== "PENDING_PAYMENT" || !attempt.paymentId?.trim()) {
    return false;
  }
  // `CREATED` = job ainda gerando cobrança; `process` não ajuda.
  return attempt.paymentStatus !== "CREATED";
}

export function pendingBookingBannerPhase(
  attempt: BookingAttemptResponse,
): "payment" | "confirming" {
  return isBookingAwaitingBackendConfirmation(attempt)
    ? "confirming"
    : "payment";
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
    const parsed = JSON.parse(raw) as PendingBookingSnapshot & {
      specialistId?: string;
    };
    if (!parsed?.appointmentDate || !parsed?.appointmentTime) return null;
    return {
      specialistId: parsed.specialistId?.trim() ?? "",
      specialistName: parsed.specialistName ?? "",
      specialistRole: parsed.specialistRole ?? "",
      specialistPhotoUrl: parsed.specialistPhotoUrl ?? "",
      appointmentDate: parsed.appointmentDate,
      appointmentTime: parsed.appointmentTime,
      timeZone: parsed.timeZone ?? "",
    };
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
  clearPendingBookingIdempotentContext();
}

function readDismissedBookingAttemptIds(): string[] {
  try {
    const raw = sessionStorage.getItem(DISMISSED_BOOKING_ATTEMPT_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === "string" && Boolean(id));
  } catch {
    return [];
  }
}

export function isBookingAttemptDismissedLocally(
  bookingAttemptId: string,
): boolean {
  if (!bookingAttemptId) return false;
  return readDismissedBookingAttemptIds().includes(bookingAttemptId);
}

let activePendingBookingPollAbort: AbortController | null = null;

/** Interrompe `fetch`/polling de tentativa pendente (checkout, home, etc.). */
export function registerPendingBookingPollAbort(
  controller: AbortController,
): void {
  activePendingBookingPollAbort?.abort();
  activePendingBookingPollAbort = controller;
}

export function unregisterPendingBookingPollAbort(
  controller: AbortController,
): void {
  if (activePendingBookingPollAbort === controller) {
    activePendingBookingPollAbort = null;
  }
}

export function abortActivePendingBookingPoll(): void {
  activePendingBookingPollAbort?.abort();
  activePendingBookingPollAbort = null;
}

/** Usuário descartou o banner na home (a tentativa pode ainda existir no backend). */
export function dismissPendingBookingLocally(bookingAttemptId: string): void {
  if (!bookingAttemptId) return;
  abortActivePendingBookingPoll();
  try {
    const ids = new Set(readDismissedBookingAttemptIds());
    ids.add(bookingAttemptId);
    sessionStorage.setItem(
      DISMISSED_BOOKING_ATTEMPT_IDS_KEY,
      JSON.stringify([...ids]),
    );
  } catch {
    /* ignore */
  }
  clearPendingBookingStorage();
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

/** Aguardando `paymentUrl` do Asaas após criar a cobrança (700ms → até 2,5s). */
export function nextPollDelayMsForPaymentUrl(attemptIndex: number): number {
  return Math.min(2500, 700 + attemptIndex * 350);
}

const BOOKING_ATTEMPT_CLIENT_FETCH_TIMEOUT_MS = 22_000;

/** Evita requisição pendente indefinidamente no checkout. */
export function mergeAbortSignals(...signals: AbortSignal[]): AbortSignal {
  const active = signals.filter((s): s is AbortSignal => Boolean(s));
  if (active.length === 0) {
    return new AbortController().signal;
  }
  if (active.length === 1) {
    return active[0]!;
  }
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any(active);
  }
  const controller = new AbortController();
  for (const signal of active) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      return controller.signal;
    }
    signal.addEventListener(
      "abort",
      () => controller.abort(signal.reason),
      { once: true },
    );
  }
  return controller.signal;
}

export function bookingAttemptFetchSignal(
  userSignal?: AbortSignal,
): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(
    BOOKING_ATTEMPT_CLIENT_FETCH_TIMEOUT_MS,
  );
  return userSignal
    ? mergeAbortSignals(userSignal, timeoutSignal)
    : timeoutSignal;
}

/** Confirmação pós-pagamento: consultas mais frequentes (1s → até 5s). */
export function nextPollDelayMsForConfirmation(attemptIndex: number): number {
  return Math.min(5000, 1000 + attemptIndex * 500);
}