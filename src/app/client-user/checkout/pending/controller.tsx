"use client";

import React from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  ClientPageHeader,
  ClientPageShell,
  clientCardClass,
} from "@/components/ClientPage";
import CheckoutFlowLoadingScreen from "../components/CheckoutFlowLoadingScreen";
import Tapume, { TAPUME_ERROR_DESCRIPTION } from "@/components/Tapume";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import {
  clearPendingBookingStorage,
  isBookingAwaitingGatewayPayment,
  isBookingPaymentBeingPrepared,
  extractBookingPaymentUrl,
  isBookingConfirmed,
  isBookingAttemptFailed,
  redirectToBookingPaymentUrl,
  readPendingBookingAttemptId,
  readPendingBookingSnapshot,
} from "@/utils/bookingAttempt";
import {
  BookingAttemptFlowError,
  ClientUserApiError,
  ensureBookingPaymentUrl,
  fetchBookingAttempt,
  syncBookingAttemptPaymentState,
  waitForBookingConfirmation,
} from "../../services/clientUserApi";
import { RoutesUrls } from "@/utils/enum/routes-url";

export default function CheckoutPendingController() {
  const router = useRouter();
  const [statusText, setStatusText] = React.useState(
    "Confirmando seu pagamento com a operadora…",
  );
  const [failed, setFailed] = React.useState(false);
  const [gatewayResumeUrl, setGatewayResumeUrl] = React.useState<string | null>(
    null,
  );
  const [loadingVariant, setLoadingVariant] = React.useState<
    "preparing-link" | "confirming-payment"
  >("confirming-payment");
  const bookingSnapshot = React.useMemo(
    () => readPendingBookingSnapshot(),
    [],
  );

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

        if (
          current.paymentId &&
          current.status === "PENDING_PAYMENT" &&
          current.paymentStatus !== "CREATED"
        ) {
          setStatusText("Verificando pagamento com a operadora…");
          current = await syncBookingAttemptPaymentState(current, {
            signal: abort.signal,
          });
        }

        if (isBookingConfirmed(current)) {
          clearPendingBookingStorage();
          toast.success("Agendamento confirmado!");
          router.replace(RoutesUrls.CLIENT_HOME);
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
            setLoadingVariant("preparing-link");
            setStatusText(
              "Gerando o link de pagamento com a operadora. Aguarde um instante.",
            );
          } else {
            setLoadingVariant("preparing-link");
          }
          current = await ensureBookingPaymentUrl(current, {
            signal: abort.signal,
          });
          const paymentUrl = extractBookingPaymentUrl(current);
          if (!paymentUrl) {
            throw new ClientUserApiError(
              "Link de pagamento indisponível. Tente novamente.",
              502,
            );
          }
          if (redirectToBookingPaymentUrl(paymentUrl)) {
            return;
          }
          setGatewayResumeUrl(paymentUrl);
          setStatusText(
            "Seu pagamento ainda não foi concluído. Você pode voltar ao checkout do Asaas quando quiser.",
          );
          return;
        }

        setLoadingVariant("confirming-payment");
        setStatusText(
          "Recebemos seu pagamento. Estamos finalizando o agendamento no sistema.",
        );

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
        router.replace(RoutesUrls.CLIENT_HOME);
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

  if (gatewayResumeUrl) {
    return (
      <ClientPageShell>
        <div className={`flex flex-col gap-6 p-6 ${clientCardClass}`}>
          <ClientPageHeader
            title="Pagamento pendente"
            description={statusText}
            align="center"
          />
          <PrimaryButton
            text="Continuar no pagamento"
            onClick={() => redirectToBookingPaymentUrl(gatewayResumeUrl)}
          />
          <button
            type="button"
            onClick={() => router.push("/client-user/checkout")}
            className="text-center text-sm font-medium text-blue underline"
          >
            Voltar ao checkout da Pulsar
          </button>
        </div>
      </ClientPageShell>
    );
  }

  if (failed) {
    const isMissingPending =
      statusText === "Nenhum pagamento pendente encontrado.";

    return (
      <ClientPageShell>
        {isMissingPending ? (
          <Tapume
            variant="empty"
            size="page"
            title="Nenhum pagamento pendente"
            description="Não encontramos um pagamento em andamento. Escolha um especialista para começar um novo agendamento."
            action={{
              label: "Encontrar especialista",
              href: RoutesUrls.FIND_SPECIALIST,
            }}
          />
        ) : (
          <Tapume
            variant="error"
            size="page"
            title="Não foi possível confirmar o pagamento"
            description={statusText || TAPUME_ERROR_DESCRIPTION}
            action={{
              label: "Voltar ao checkout",
              href: "/client-user/checkout",
            }}
          />
        )}
      </ClientPageShell>
    );
  }

  return (
    <CheckoutFlowLoadingScreen
      variant={loadingVariant}
      statusLine={statusText}
      specialistName={bookingSnapshot?.specialistName}
      specialistRole={bookingSnapshot?.specialistRole}
      specialistPhotoUrl={bookingSnapshot?.specialistPhotoUrl}
      appointmentDate={bookingSnapshot?.appointmentDate}
      appointmentTime={bookingSnapshot?.appointmentTime}
      timeZone={bookingSnapshot?.timeZone}
    />
  );
}