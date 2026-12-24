"use client";

import React from "react";
import { toast } from "sonner";
import SessionsView from "../view/index.view";
import { NextSessionCardProps } from "../components/NextSessionsList/NextSessionCard";
import { HistorySessionCardProps } from "../components/HistorySessionsList/HistorySessionCard";
import {
  ClientUserApiError,
  cancelClientSession,
  fetchClientSessionsWithPaymentCheck,
} from "../../services/clientUserApi";
import { useAuth } from "@/auth/useAuth";
import { useRouter } from "next/navigation";
import { RoutesUrls } from "@/utils/enum/routes-url";
import CancelSessionModal from "../../components/CancelSessionModal";
import { contactWhatsappUtil } from "@/utils/contact-whatsapp";
import {
  SESSION_CANCEL_SUCCESS_MESSAGE,
  sessionCancelErrorMessage,
} from "../../services/clientUserMessages";

const LOAD_ERROR_FALLBACK =
  "Tente novamente em instantes. Se o problema continuar, entre em contato com o suporte.";

export default function SessionsController() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [retryCount, setRetryCount] = React.useState(0);
  const [nextSessions, setNextSessions] = React.useState<
    NextSessionCardProps[]
  >([]);
  const [historySessions, setHistorySessions] = React.useState<
    HistorySessionCardProps[]
  >([]);
  const [cancellingSessionId, setCancellingSessionId] = React.useState<
    string | null
  >(null);
  const [cancelTargetId, setCancelTargetId] = React.useState<string | null>(
    null,
  );
  const [cancelConfirmError, setCancelConfirmError] = React.useState<
    string | null
  >(null);

  React.useEffect(() => {
    if (!authLoading && !user) {
      router.replace(RoutesUrls.LOGIN);
    }
  }, [authLoading, user, router]);

  React.useEffect(() => {
    if (authLoading || !user) return;

    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const data = await fetchClientSessionsWithPaymentCheck();
        if (cancelled) return;
        setLoadError(null);
        setNextSessions(data.nextSessions);
        setHistorySessions(data.historySessions);
      } catch (error) {
        if (cancelled) return;
        if (
          error instanceof ClientUserApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          toast.error("Sua sessão expirou. Entre novamente.");
          await logout();
          router.replace(RoutesUrls.LOGIN);
          return;
        }
        setNextSessions([]);
        setHistorySessions([]);
        setLoadError(
          error instanceof ClientUserApiError
            ? error.message
            : LOAD_ERROR_FALLBACK,
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user, retryCount, logout, router]);

  const handleRetry = React.useCallback(() => {
    setLoadError(null);
    setRetryCount((n) => n + 1);
  }, []);

  const loadSessions = React.useCallback(async () => {
    const data = await fetchClientSessionsWithPaymentCheck();
    setLoadError(null);
    setNextSessions(data.nextSessions);
    setHistorySessions(data.historySessions);
  }, []);

  const cancelModalSession = React.useMemo(
    () =>
      nextSessions.find((session) => session.sessionId === cancelTargetId) ??
      null,
    [cancelTargetId, nextSessions],
  );

  const handleCancelSession = React.useCallback((sessionId: string) => {
    setCancelConfirmError(null);
    setCancelTargetId(sessionId);
  }, []);

  const handleRescheduleSession = React.useCallback(
    (sessionId: string) => {
      const session = nextSessions.find((item) => item.sessionId === sessionId);
      if (!session) return;

      contactWhatsappUtil(
        session.specialistWpp,
        `Olá ${session.specialistName}, gostaria de reagendar nossa sessão agendada para ${session.sessionDate} às ${session.sessionTime}. Podemos combinar um novo horário?`,
      );
    },
    [nextSessions],
  );

  const handleCloseCancelModal = React.useCallback(() => {
    if (cancellingSessionId) return;
    setCancelConfirmError(null);
    setCancelTargetId(null);
  }, [cancellingSessionId]);

  const handleConfirmCancelSession = React.useCallback(async () => {
    if (!cancelTargetId) return;

    setCancelConfirmError(null);
    setCancellingSessionId(cancelTargetId);
    try {
      await cancelClientSession(cancelTargetId);
      toast.success(SESSION_CANCEL_SUCCESS_MESSAGE);
      setCancelTargetId(null);
      await loadSessions();
    } catch (error) {
      const message = sessionCancelErrorMessage(error);
      setCancelConfirmError(message);
      toast.error(message);
    } finally {
      setCancellingSessionId(null);
    }
  }, [cancelTargetId, loadSessions]);

  if (authLoading) {
    return (
      <SessionsView loading nextSessions={[]} historySessions={[]} />
    );
  }

  return (
    <>
      <SessionsView
        loading={loading}
        loadError={loadError}
        onRetry={handleRetry}
        onCancelSession={handleCancelSession}
        onRescheduleSession={handleRescheduleSession}
        cancellingSessionId={cancellingSessionId}
        nextSessions={nextSessions}
        historySessions={historySessions}
      />
      {cancelModalSession ? (
        <CancelSessionModal
          isOpen
          onClose={handleCloseCancelModal}
          onConfirm={handleConfirmCancelSession}
          isConfirming={cancellingSessionId === cancelModalSession.sessionId}
          specialistName={cancelModalSession.specialistName}
          sessionDate={cancelModalSession.sessionDate}
          sessionTime={cancelModalSession.sessionTime}
          startTimeIso={cancelModalSession.startTimeIso}
          confirmError={cancelConfirmError}
        />
      ) : null}
    </>
  );
}