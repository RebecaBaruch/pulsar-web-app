"use client";

import React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import {
  ClientPageHeader,
  ClientPageShell,
  clientCardClass,
} from "@/components/ClientPage";
import {
  clearPendingBookingStorage,
  isBookingAwaitingGatewayPayment,
  isBookingPaymentBeingPrepared,
  isBookingConfirmed,
  isBookingAttemptFailed,
  redirectToBookingPaymentUrl,
  readPendingBookingAttemptId,
} from "@/utils/bookingAttempt";
import {
  BookingAttemptFlowError,
  ClientUserApiError,
  fetchBookingAttempt,
  waitForBookingConfirmation,
  waitForBookingPaymentUrl,
} from "../../services/clientUserApi";
import { RoutesUrls } from "@/utils/enum/routes-url";

export default function CheckoutPendingController() {
  const router = useRouter();
  const [statusText, setStatusText] = React.useState(
    "Confirmando seu pagamento com a operadora…",
  );
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    const attemptId = readPendingBookingAttemptId();
    if (!attemptId) {
      setStatusText("Nenhum pagamento pendente encontrado.");
      setFailed(true);
      return;
    }

    const abort = new AbortController();

    (async () => {
      try {
        let current = await fetchBookingAttempt(attemptId);

        if (isBookingConfirmed(current)) {
          clearPendingBookingStorage();
          toast.success("Agendamento confirmado!");
          router.replace(RoutesUrls.CLIENT_SESSIONS);
          return;
        }

        if (isBookingAttemptFailed(current)) {
          throw new BookingAttemptFlowError(
            current.status === "EXPIRED"
              ? "O prazo para pagamento expirou. Inicie um novo agendamento."
              : "Não foi possível concluir o pagamento. Tente novamente.",
            current,
          );
        }

        if (isBookingAwaitingGatewayPayment(current)) {
          if (isBookingPaymentBeingPrepared(current)) {
            setStatusText("Preparando link de pagamento…");
            current = await waitForBookingPaymentUrl(attemptId, {
              signal: abort.signal,
            });
          }
          if (redirectToBookingPaymentUrl(current.paymentUrl)) {
            return;
          }
          throw new ClientUserApiError(
            "Link de pagamento indisponível. Tente novamente.",
            502,
          );
        }

        setStatusText("Confirmando seu pagamento com a operadora…");

        await waitForBookingConfirmation(attemptId, {
          signal: abort.signal,
          onUpdate: (attempt) => {
            if (attempt.paymentStatus === "PENDING") {
              setStatusText(
                "Pagamento recebido. Estamos finalizando seu agendamento…",
              );
            }
          },
        });

        clearPendingBookingStorage();
        toast.success("Agendamento confirmado!");
        router.replace(RoutesUrls.CLIENT_SESSIONS);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        const message =
          error instanceof BookingAttemptFlowError
            ? error.message
            : error instanceof ClientUserApiError
              ? error.message
              : "Não foi possível confirmar o pagamento.";

        setStatusText(message);
        setFailed(true);
        clearPendingBookingStorage();
      }
    })();

    return () => abort.abort();
  }, [router]);

  return (
    <ClientPageShell>
      <div className={`flex flex-col gap-6 p-6 ${clientCardClass}`}>
        <ClientPageHeader
          title="Confirmando agendamento"
          description={statusText}
          align="center"
        />
        {failed ? (
          <PrimaryButton
            text="Voltar ao checkout"
            type="button"
            onClick={() => router.push("/client-user/checkout")}
          />
        ) : (
          <p className="text-center text-sm text-gray-dark" aria-live="polite">
            Isso pode levar alguns segundos. Não feche esta página.
          </p>
        )}
      </div>
    </ClientPageShell>
  );
}