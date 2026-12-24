"use client";

import React from "react";
import Home from "../view/index.view";
import { useAuth } from "@/auth/useAuth";
import { useRouter } from "next/navigation";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { toast } from "sonner";
import {
  ClientUserApiError,
  cancelClientSession,
  fetchBookingAttempt,
  fetchClientSessions,
} from "../../services/clientUserApi";
import { pickHomeNextSession } from "../../services/sessionMappers";
import type { NextSessionCardProps } from "../../sessions/components/NextSessionsList/NextSessionCard";
import type { PendingBookingBannerProps } from "../components/PendingBookingBanner";
import type { BookingAttemptResponse } from "@/types/backend";
import {
  clearPendingBookingStorage,
  isBookingAttemptFailed,
  isBookingConfirmed,
  nextPollDelayMs,
  readPendingBookingAttemptId,
  readPendingBookingSnapshot,
  sleep,
} from "@/utils/bookingAttempt";
import { daysUntil } from "@/utils/sessionSchedule";
import { getFirstName } from "@/utils/timeGreeting";
import { contactWhatsappUtil } from "@/utils/contact-whatsapp";
import CancelSessionModal from "../../components/CancelSessionModal";
import {
  SESSION_CANCEL_SUCCESS_MESSAGE,
  sessionCancelErrorMessage,
} from "../../services/clientUserMessages";

const LOAD_ERROR_FALLBACK =
  "Tente novamente em instantes. Se o problema continuar, entre em contato com o suporte.";

/** Listagem indisponível no backend: na home tratamos como “sem próxima sessão”. */
function isSessionsListUnavailable(error: unknown): boolean {
  return error instanceof ClientUserApiError && error.status === 503;
}

function buildPendingBookingProps(
  attempt: BookingAttemptResponse,
): PendingBookingBannerProps | null {
  const snapshot = readPendingBookingSnapshot();
  const sessionDate = snapshot?.appointmentDate
    ? new Date(snapshot.appointmentDate).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long",
      })
    : "—";

  return {
    specialistName: snapshot?.specialistName ?? "Especialista",
    specialistRole: snapshot?.specialistRole,
    profilePictureUrl: snapshot?.specialistPhotoUrl,
    sessionDate,
    sessionTime: snapshot?.appointmentTime ?? "—",
    timeZoneLabel: snapshot?.timeZone,
    phase: attempt.paymentStatus === "PAID" ? "confirming" : "payment",
    paymentUrl: attempt.paymentUrl,
    expiresAt: attempt.expiresAt,
  };
}

export default function HomeController() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [sessionsLoading, setSessionsLoading] = React.useState(true);
  const [sessionsLoadError, setSessionsLoadError] = React.useState<
    string | null
  >(null);
  const [retryCount, setRetryCount] = React.useState(0);
  const [nextSession, setNextSession] =
    React.useState<NextSessionCardProps | null>(null);
  const [pendingBooking, setPendingBooking] =
    React.useState<PendingBookingBannerProps | null>(null);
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
    if (!loading && !user) {
      router.replace(RoutesUrls.LOGIN);
    }
  }, [loading, user, router]);

  React.useEffect(() => {
    if (loading || !user) return;

    let cancelled = false;

    (async () => {
      setSessionsLoading(true);
      try {
        const data = await fetchClientSessions();
        if (cancelled) return;
        setSessionsLoadError(null);
        setNextSession(pickHomeNextSession(data.nextSessions));
      } catch (error) {
        if (cancelled) return;
        if (
          error instanceof ClientUserApiError &&
          (error.status === 401 || error.status === 403)
        ) {
          return;
        }
        setNextSession(null);
        if (isSessionsListUnavailable(error)) {
          setSessionsLoadError(null);
        } else {
          setSessionsLoadError(
            error instanceof ClientUserApiError
              ? error.message
              : LOAD_ERROR_FALLBACK,
          );
        }
      } finally {
        if (!cancelled) setSessionsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, user, retryCount]);

  React.useEffect(() => {
    if (loading || !user) return;

    const attemptId = readPendingBookingAttemptId();
    if (!attemptId) {
      setPendingBooking(null);
      return;
    }

    let cancelled = false;
    let pollIndex = 0;

    const syncAttempt = async () => {
      try {
        const attempt = await fetchBookingAttempt(attemptId);
        if (cancelled) return;

        if (isBookingConfirmed(attempt)) {
          clearPendingBookingStorage();
          setPendingBooking(null);
          toast.success("Agendamento confirmado!");
          const data = await fetchClientSessions();
          setSessionsLoadError(null);
          setNextSession(pickHomeNextSession(data.nextSessions));
          return;
        }

        if (isBookingAttemptFailed(attempt)) {
          clearPendingBookingStorage();
          setPendingBooking(null);
          return;
        }

        setPendingBooking(buildPendingBookingProps(attempt));
      } catch {
        if (!cancelled) setPendingBooking(null);
      }
    };

    void syncAttempt();

    const loop = async () => {
      while (!cancelled) {
        await sleep(nextPollDelayMs(pollIndex));
        pollIndex += 1;
        if (cancelled) break;
        await syncAttempt();
      }
    };

    void loop();

    return () => {
      cancelled = true;
    };
  }, [loading, user, retryCount]);

  const handlePendingBookingAction = React.useCallback(() => {
    router.push("/client-user/checkout/pending");
  }, [router]);

  const handleRetrySessions = React.useCallback(() => {
    setSessionsLoadError(null);
    setRetryCount((n) => n + 1);
  }, []);

  const reloadNextSession = React.useCallback(async () => {
    const data = await fetchClientSessions();
    setSessionsLoadError(null);
    setNextSession(pickHomeNextSession(data.nextSessions));
  }, []);

  const handleRescheduleSession = React.useCallback(
    (sessionId: string) => {
      const session = nextSession;
      if (!session?.sessionId || session.sessionId !== sessionId) return;

      contactWhatsappUtil(
        session.specialistWpp,
        `Olá ${session.specialistName}, gostaria de reagendar nossa sessão agendada para ${session.sessionDate} às ${session.sessionTime}. Podemos combinar um novo horário?`,
      );
    },
    [nextSession],
  );

  const cancelModalSession = React.useMemo(() => {
    if (!cancelTargetId || nextSession?.sessionId !== cancelTargetId) {
      return null;
    }
    return nextSession;
  }, [cancelTargetId, nextSession]);

  const handleCancelSession = React.useCallback((sessionId: string) => {
    setCancelConfirmError(null);
    setCancelTargetId(sessionId);
  }, []);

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
      await reloadNextSession();
    } catch (error) {
      const message = sessionCancelErrorMessage(error);
      setCancelConfirmError(message);
      toast.error(message);
    } finally {
      setCancellingSessionId(null);
    }
  }, [cancelTargetId, reloadNextSession]);

  if (loading) return <Home loading={true} />;

  const nextSessionMeta = nextSession
    ? {
        sessionId: nextSession.sessionId,
        profilePictureUrl: nextSession.profilePic,
        name: nextSession.specialistName,
        description: `${nextSession.specialistType} • ${nextSession.credentialCode}`,
        phoneNumber: nextSession.specialistWpp,
        daysCount: daysUntil(
          nextSession.startTimeIso ?? nextSession.sessionDate,
        ),
        sessionDate: nextSession.sessionDate,
        sessionTime: nextSession.sessionTime,
        sessionStatus: nextSession.sessionStatus,
      }
    : null;

  return (
    <>
      <Home
        userName={getFirstName(user?.name, "você")}
        sessionsLoading={sessionsLoading}
        sessionsLoadError={sessionsLoadError}
        onRetrySessions={handleRetrySessions}
        nextSession={nextSessionMeta}
        pendingBooking={pendingBooking}
        onPendingBookingAction={handlePendingBookingAction}
        onCancelSession={handleCancelSession}
        onRescheduleSession={handleRescheduleSession}
        cancellingSessionId={cancellingSessionId}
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