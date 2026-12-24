"use client";

import React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import CheckoutView from "../view/index.view";
import CheckoutSkeleton from "../components/CheckoutSkeleton";
import CheckoutGatewayLoading from "../components/GatewayLoading";
import Tapume from "@/components/Tapume";
import { ClientPageShell } from "@/components/ClientPage";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { PaymentMethod } from "../components/PaymentOptions";
import { useBooking, type BookingDetails } from "@/context/BookingContext";
import { buildSessionWindow } from "@/utils/sessionSchedule";
import {
  isBookingAttemptFailed,
  isBookingAwaitingGatewayPayment,
  isBookingConfirmed,
  clearPendingBookingStorage,
  extractBookingPaymentUrl,
  normalizePaymentUrlString,
  isBookingAttemptDismissedLocally,
  bookingAttemptRequestEquals,
  readPendingBookingAttemptId,
  readPendingBookingIdempotentContext,
  readPendingBookingSnapshot,
  redirectToBookingPaymentUrl,
  resolveCheckoutIdempotencyKey,
  registerPendingBookingPollAbort,
  unregisterPendingBookingPollAbort,
  savePendingBookingAttemptId,
  savePendingBookingIdempotentContext,
  savePendingBookingSnapshot,
} from "@/utils/bookingAttempt";
import {
  BookingAttemptFlowError,
  ClientUserApiError,
  createBookingAttempt,
  ensureBookingPaymentUrl,
  fetchBookingAttempt,
  fetchSpecialistDetails,
} from "../../services/clientUserApi";
export default function CheckoutController() {
  return <CheckoutControllerInner />;
}

function toBackendPaymentMethod(
  method: PaymentMethod,
): "PIX" | "BOLETO" | "CREDIT_CARD" {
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

function CheckoutControllerInner() {
  const router = useRouter();
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>("pix");
  const [submitting, setSubmitting] = React.useState(false);
  const [checkoutPhase, setCheckoutPhase] = React.useState<
    "idle" | "preparing" | "redirecting"
  >("idle");
  const [specialistLoading, setSpecialistLoading] = React.useState(true);
  const [price, setPrice] = React.useState(100);
  const { booking, setBooking } = useBooking();
  const [restoredBooking, setRestoredBooking] =
    React.useState<BookingDetails | null>(null);
  const [returningFromGateway, setReturningFromGateway] = React.useState(
    () => {
      const pendingId = readPendingBookingAttemptId();
      return Boolean(
        pendingId && !isBookingAttemptDismissedLocally(pendingId),
      );
    },
  );
  const effectiveBooking = booking ?? restoredBooking;
  const specialistId = effectiveBooking?.specialistId;
  const idempotencyKeyRef = React.useRef(crypto.randomUUID());
  const abortRef = React.useRef<AbortController | null>(null);
  const paymentFlowActiveRef = React.useRef(false);

  React.useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
        unregisterPendingBookingPollAbort(abortRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    const pendingId = readPendingBookingAttemptId();
    if (
      pendingId &&
      !isBookingAttemptDismissedLocally(pendingId) &&
      !paymentFlowActiveRef.current
    ) {
      router.replace("/client-user/checkout/pending");
      return;
    }

    setReturningFromGateway(false);

    if (!booking) {
      const snapshot = readPendingBookingSnapshot();
      if (snapshot?.specialistId) {
        const restored: BookingDetails = {
          specialistId: snapshot.specialistId,
          specialistName: snapshot.specialistName,
          specialistRole: snapshot.specialistRole,
          specialistPhotoUrl: snapshot.specialistPhotoUrl,
          appointmentDate: snapshot.appointmentDate,
          appointmentTime: snapshot.appointmentTime,
          timeZone: snapshot.timeZone,
        };
        setRestoredBooking(restored);
        setBooking(restored);
      }
    }
  }, [booking, router, setBooking]);

  React.useEffect(() => {
    if (
      !effectiveBooking?.specialistId ||
      !effectiveBooking.appointmentDate ||
      !effectiveBooking.appointmentTime
    ) {
      return;
    }

    const { startTime, endTime } = buildSessionWindow(
      effectiveBooking.appointmentDate,
      effectiveBooking.appointmentTime,
    );
    const draftRequest = {
      specialistId: effectiveBooking.specialistId,
      startAt: startTime,
      endAt: endTime,
      paymentMethod: toBackendPaymentMethod(paymentMethod),
    };

    const stored = readPendingBookingIdempotentContext();
    if (stored && bookingAttemptRequestEquals(stored.body, draftRequest)) {
      idempotencyKeyRef.current = stored.idempotencyKey;
      return;
    }

    idempotencyKeyRef.current = crypto.randomUUID();
  }, [
    effectiveBooking?.specialistId,
    effectiveBooking?.appointmentDate,
    effectiveBooking?.appointmentTime,
    paymentMethod,
  ]);

  React.useEffect(() => {
    if (!specialistId) {
      setSpecialistLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const details = await fetchSpecialistDetails(specialistId);
        if (cancelled || !details?.price) return;
        setPrice(details.price);
      } catch {
        if (!cancelled) {
          toast.error("Não foi possível carregar o valor da sessão.");
        }
      } finally {
        if (!cancelled) setSpecialistLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [specialistId]);

  const appointmentDetails = effectiveBooking
    ? {
        specialistName: effectiveBooking.specialistName,
        specialistRole: effectiveBooking.specialistRole,
        specialistPhotoUrl: effectiveBooking.specialistPhotoUrl,
        appointmentDate: effectiveBooking.appointmentDate
          ? new Date(effectiveBooking.appointmentDate).toLocaleDateString(
              "pt-BR",
              {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              },
            )
          : "",
        appointmentTime: effectiveBooking.appointmentTime,
        timeZone: effectiveBooking.timeZone,
      }
    : null;

  const handlePaymentMethodChange = (value: PaymentMethod) => {
    setPaymentMethod(value);
  };

  const resetGatewayFlow = React.useCallback(() => {
    paymentFlowActiveRef.current = false;
    setSubmitting(false);
    setCheckoutPhase("idle");
    if (abortRef.current) {
      unregisterPendingBookingPollAbort(abortRef.current);
    }
  }, []);

  const failGatewayAndReturnHome = React.useCallback(
    (message: string, onDone?: () => void) => {
      abortRef.current?.abort();
      paymentFlowActiveRef.current = false;
      setSubmitting(false);
      if (abortRef.current) {
        unregisterPendingBookingPollAbort(abortRef.current);
      }
      toast.error(message);
      onDone?.();
      router.replace(RoutesUrls.CLIENT_HOME);
    },
    [router],
  );

  const resolvePaymentUrl = (attempt: {
    paymentUrl?: string | null;
  }): string | null => {
    if (typeof attempt.paymentUrl === "string" && attempt.paymentUrl.trim()) {
      return (
        normalizePaymentUrlString(attempt.paymentUrl) ??
        extractBookingPaymentUrl(attempt)
      );
    }
    return extractBookingPaymentUrl(attempt);
  };

  const handlePayment = async () => {
    if (!effectiveBooking || submitting) return;

    paymentFlowActiveRef.current = true;
    setSubmitting(true);
    setCheckoutPhase("preparing");
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    registerPendingBookingPollAbort(abort);
    let navigatedToGateway = false;
    let exitingToHome = false;

    try {
      const { startTime, endTime } = buildSessionWindow(
        effectiveBooking.appointmentDate,
        effectiveBooking.appointmentTime,
      );

      const bookingRequest = {
        specialistId: effectiveBooking.specialistId,
        startAt: startTime,
        endAt: endTime,
        paymentMethod: toBackendPaymentMethod(paymentMethod),
      };

      const pendingId = readPendingBookingAttemptId();
      if (pendingId) {
        const existing = await fetchBookingAttempt(pendingId);
        if (isBookingConfirmed(existing)) {
          clearPendingBookingStorage();
          router.replace("/client-user/checkout/pending");
          return;
        }
        if (isBookingAttemptFailed(existing)) {
          clearPendingBookingStorage();
        } else if (existing.paymentStatus === "PAID") {
          router.replace("/client-user/checkout/pending");
          return;
        } else if (isBookingAwaitingGatewayPayment(existing)) {
          const withUrl = await ensureBookingPaymentUrl(existing, {
            signal: abort.signal,
          });
          const paymentUrl = resolvePaymentUrl(withUrl);
          if (!paymentUrl) {
            throw new ClientUserApiError(
              "Link de pagamento indisponível. Tente novamente.",
              502,
            );
          }
          setCheckoutPhase("redirecting");
          navigatedToGateway = redirectToBookingPaymentUrl(paymentUrl);
          if (!navigatedToGateway) {
            throw new ClientUserApiError(
              "Não foi possível abrir o checkout do Asaas. Tente novamente.",
              502,
            );
          }
          return;
        }
      }

      const idempotencyKey = resolveCheckoutIdempotencyKey(
        bookingRequest,
        idempotencyKeyRef.current,
      );
      idempotencyKeyRef.current = idempotencyKey;
      savePendingBookingIdempotentContext(idempotencyKey, bookingRequest);

      const attempt = await createBookingAttempt(
        bookingRequest,
        idempotencyKey,
        { signal: abort.signal },
      );
      savePendingBookingAttemptId(attempt.bookingAttemptId);
      savePendingBookingSnapshot({
        specialistId: effectiveBooking.specialistId,
        specialistName: effectiveBooking.specialistName,
        specialistRole: effectiveBooking.specialistRole,
        specialistPhotoUrl: effectiveBooking.specialistPhotoUrl,
        appointmentDate: effectiveBooking.appointmentDate,
        appointmentTime: effectiveBooking.appointmentTime,
        timeZone: effectiveBooking.timeZone,
      });

      const withUrl = await ensureBookingPaymentUrl(attempt, {
        signal: abort.signal,
      });

      const paymentUrl = resolvePaymentUrl(withUrl);
      if (!paymentUrl) {
        throw new ClientUserApiError(
          "Link de pagamento indisponível. Tente novamente.",
          502,
        );
      }

      setCheckoutPhase("redirecting");
      navigatedToGateway = redirectToBookingPaymentUrl(paymentUrl);
      if (!navigatedToGateway) {
        throw new ClientUserApiError(
          "Não foi possível abrir o checkout do Asaas. Tente novamente.",
          502,
        );
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        resetGatewayFlow();
        return;
      }
      if (error instanceof DOMException && error.name === "TimeoutError") {
        exitingToHome = true;
        failGatewayAndReturnHome(
          "A conexão com o servidor demorou demais. Volte à home e tente novamente.",
        );
        return;
      }

      if (error instanceof ClientUserApiError && error.status >= 500) {
        exitingToHome = true;
        failGatewayAndReturnHome(
          "O servidor encontrou um problema ao preparar o pagamento. Volte à home e tente novamente.",
        );
        return;
      }

      const message =
        error instanceof BookingAttemptFlowError
          ? error.message
          : error instanceof ClientUserApiError
            ? error.message
            : error instanceof Error
              ? error.message
              : "Não foi possível preparar o pagamento.";

      exitingToHome = true;
      failGatewayAndReturnHome(message);
    } finally {
      if (!navigatedToGateway && !exitingToHome) {
        resetGatewayFlow();
      }
    }
  };

  if (returningFromGateway) {
    return <CheckoutSkeleton />;
  }

  if (!appointmentDetails) {
    return (
      <ClientPageShell>
        <Tapume
          variant="empty"
          size="page"
          title="Dados do agendamento ausentes"
          description="Selecione um horário com o especialista para continuar o checkout."
          action={{
            label: "Encontrar especialista",
            href: RoutesUrls.FIND_SPECIALIST,
          }}
        />
      </ClientPageShell>
    );
  }

  if (specialistLoading) {
    return <CheckoutSkeleton />;
  }

  if (checkoutPhase === "preparing" || checkoutPhase === "redirecting") {
    return <CheckoutGatewayLoading phase={checkoutPhase} />;
  }

  return (
    <CheckoutView
      appointmentDetails={appointmentDetails}
      price={price}
      paymentMethod={paymentMethod}
      onPaymentMethodChange={handlePaymentMethodChange}
      onPaymentClick={handlePayment}
      submitting={submitting}
    />
  );
}