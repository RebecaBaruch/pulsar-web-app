"use client";

import React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import CheckoutView from "../view/index.view";
import CheckoutSkeleton from "../components/CheckoutSkeleton";
import Tapume from "@/components/Tapume";
import { ClientPageShell } from "@/components/ClientPage";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { PaymentMethod } from "../components/PaymentOptions";
import { useBooking } from "@/context/BookingContext";
import { buildSessionWindow } from "@/utils/sessionSchedule";
import {
  isBookingAttemptFailed,
  isBookingAwaitingGatewayPayment,
  isBookingConfirmed,
  isBookingPaymentUrlReady,
  clearPendingBookingStorage,
  readPendingBookingAttemptId,
  redirectToBookingPaymentUrl,
  savePendingBookingAttemptId,
  savePendingBookingSnapshot,
} from "@/utils/bookingAttempt";
import {
  BookingAttemptFlowError,
  ClientUserApiError,
  createBookingAttempt,
  fetchBookingAttempt,
  fetchSpecialistDetails,
  waitForBookingPaymentUrl,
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
  const { booking } = useBooking();
  const specialistId = booking?.specialistId;
  const idempotencyKeyRef = React.useRef(crypto.randomUUID());
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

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

  const appointmentDetails = booking
    ? {
        specialistName: booking.specialistName,
        specialistRole: booking.specialistRole,
        specialistPhotoUrl: booking.specialistPhotoUrl,
        appointmentDate: booking.appointmentDate
          ? new Date(booking.appointmentDate).toLocaleDateString("pt-BR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })
          : "",
        appointmentTime: booking.appointmentTime,
        timeZone: booking.timeZone,
      }
    : null;

  const handlePaymentMethodChange = (value: PaymentMethod) => {
    setPaymentMethod(value);
  };

  const payButtonLabel =
    checkoutPhase === "preparing"
      ? "Preparando pagamento…"
      : checkoutPhase === "redirecting"
        ? "Abrindo pagamento…"
        : submitting
          ? "Processando…"
          : "Ir para o pagamento";

  const handlePayment = async () => {
    if (!booking || submitting) return;

    setSubmitting(true);
    setCheckoutPhase("preparing");
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;

    try {
      const { startTime, endTime } = buildSessionWindow(
        booking.appointmentDate,
        booking.appointmentTime,
      );

      const attempt = await createBookingAttempt(
        {
          specialistId: booking.specialistId,
          startAt: startTime,
          endAt: endTime,
          paymentMethod: toBackendPaymentMethod(paymentMethod),
        },
        idempotencyKeyRef.current,
      );

      savePendingBookingAttemptId(attempt.bookingAttemptId);
      savePendingBookingSnapshot({
        specialistName: booking.specialistName,
        specialistRole: booking.specialistRole,
        specialistPhotoUrl: booking.specialistPhotoUrl,
        appointmentDate: booking.appointmentDate,
        appointmentTime: booking.appointmentTime,
        timeZone: booking.timeZone,
      });

      const withUrl = attempt.paymentUrl
        ? attempt
        : await waitForBookingPaymentUrl(attempt.bookingAttemptId, {
            signal: abort.signal,
          });

      const paymentUrl = withUrl.paymentUrl?.trim();
      if (!paymentUrl) {
        throw new ClientUserApiError(
          "Link de pagamento indisponível. Tente novamente.",
          502,
        );
      }

      setCheckoutPhase("redirecting");
      redirectToBookingPaymentUrl(paymentUrl);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      const message =
        error instanceof BookingAttemptFlowError
          ? error.message
          : error instanceof ClientUserApiError
            ? error.message
            : error instanceof Error
              ? error.message
              : "Erro ao processar pagamento.";

      toast.error(message);
      setCheckoutPhase("idle");
    } finally {
      setSubmitting(false);
    }
  };

  React.useEffect(() => {
    const pendingId = readPendingBookingAttemptId();
    if (!pendingId) return;

    let cancelled = false;

    (async () => {
      try {
        const attempt = await fetchBookingAttempt(pendingId);
        if (cancelled || isBookingConfirmed(attempt)) return;

        if (isBookingAttemptFailed(attempt)) {
          clearPendingBookingStorage();
          return;
        }

        if (attempt.paymentStatus === "PAID") {
          router.replace("/client-user/checkout/pending");
          return;
        }

        if (
          isBookingAwaitingGatewayPayment(attempt) &&
          isBookingPaymentUrlReady(attempt)
        ) {
          redirectToBookingPaymentUrl(attempt.paymentUrl);
        }
      } catch {
        /* ignore — usuário pode iniciar novo checkout */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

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
    return <CheckoutSkeleton appointmentDetails={appointmentDetails} />;
  }

  return (
    <CheckoutView
      appointmentDetails={appointmentDetails}
      price={price}
      paymentMethod={paymentMethod}
      onPaymentMethodChange={handlePaymentMethodChange}
      onPaymentClick={handlePayment}
      submitting={submitting}
      payButtonLabel={payButtonLabel}
    />
  );
}