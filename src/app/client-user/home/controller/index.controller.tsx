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
  fetchClientSessionsWithPaymentCheck,
  nudgeBookingPaymentProcessing,
  syncBookingAttemptPaymentState,
} from "../../services/clientUserApi";
import { pickHomeNextSession } from "../../services/sessionMappers";
import type { NextSessionCardProps } from "../../sessions/components/NextSessionsList/NextSessionCard";
import {
  buildPendingBookingScheduleLine,
  type PendingBookingBannerProps,
} from "../components/PendingBookingBanner";
import type { BookingAttemptResponse } from "@/types/backend";
import {
  abortActivePendingBookingPoll,
  clearPendingBookingStorage,
  dismissPendingBookingLocally,
  registerPendingBookingPollAbort,
  unregisterPendingBookingPollAbort,
  isBookingAttemptDismissedLocally,
  isBookingAttemptFailed,
  isBookingAwaitingBackendConfirmation,
  isBookingConfirmed,
  nextPollDelayMsForConfirmation,
  pendingBookingBannerPhase,
  readPendingBookingAttemptId,
  readPendingBookingSnapshot,
  shouldSyncBookingPaymentWithGateway,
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
import { TAPUME_ERROR_DESCRIPTION } from "@/components/Tapume";

const LOAD_ERROR_FALLBACK = TAPUME_ERROR_DESCRIPTION;

/** Listagem indisponível no backend: na home tratamos como “sem próxima sessão”. */
function isSessionsListUnavailable(error: unknown): boolean {
  return error instanceof ClientUserApiError && error.status === 503;
}

function buildPendingBookingProps(
  attempt: BookingAttemptResponse,
): PendingBookingBannerProps | null {
  const snapshot = readPendingBookingSnapshot();

  return {
    specialistName: snapshot?.specialistName ?? "Especialista",
    specialistRole: snapshot?.specialistRole,
    profilePictureUrl: snapshot?.specialistPhotoUrl,
    scheduleLine: buildPendingBookingScheduleLine(
      snapshot?.appointmentDate,
      snapshot?.appointmentTime,
      snapshot?.timeZone,
    ),
    appointmentDate: snapshot?.appointmentDate,
    appointmentTime: snapshot?.appointmentTime,
    timeZone: snapshot?.timeZone,
    phase: pendingBookingBannerPhase(attempt),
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
  const pendingBookingPollEpochRef = React.useRef(0);
  const [pendingResyncNonce, setPendingResyncNonce] = React.useState(0);

  React.useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      const attemptId = readPendingBookingAttemptId();
      if (attemptId && !isBookingAttemptDismissedLocally(attemptId)) {
        setPendingResyncNonce((n) => n + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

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
        const data = await fetchClientSessionsWithPaymentCheck();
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
    if (!attemptId || isBookingAttemptDismissedLocally(attemptId)) {
      setPendingBooking(null);
      return;
    }

    let cancelled = false;
    const pollEpoch = pendingBookingPollEpochRef.current;
    const abort = new AbortController();
    registerPendingBookingPollAbort(abort);
    let pollIndex = 0;
    let lastPaymentNudgeAt = 0;
    let pollAsConfirming = false;

    const shouldStopPolling = () =>
      cancelled ||
      abort.signal.aborted ||
      pendingBookingPollEpochRef.current !== pollEpoch ||
      readPendingBookingAttemptId() !== attemptId ||
      isBookingAttemptDismissedLocally(attemptId);

    const syncAttempt = async () => {
      if (shouldStopPolling()) {
        if (!cancelled) setPendingBooking(null);
        return true;
      }

      try {
        let attempt = await fetchBookingAttempt(attemptId, {
          signal: abort.signal,
        });
        if (shouldStopPolling()) {
          setPendingBooking(null);
          return true;
        }

        const shouldNudge =
          shouldSyncBookingPaymentWithGateway(attempt) &&
          attempt.paymentId &&
          (pollIndex === 0 || Date.now() - lastPaymentNudgeAt >= 15_000);

        if (shouldNudge) {
          lastPaymentNudgeAt = Date.now();
          attempt = await syncBookingAttemptPaymentState(attempt, {
            signal: abort.signal,
          });
          if (shouldStopPolling()) {
            setPendingBooking(null);
            return true;
          }
        } else if (
          isBookingAwaitingBackendConfirmation(attempt) &&
          attempt.paymentId &&
          Date.now() - lastPaymentNudgeAt >= 15_000
        ) {
          lastPaymentNudgeAt = Date.now();
          void nudgeBookingPaymentProcessing(attempt.paymentId);
        }

        if (isBookingConfirmed(attempt)) {
          clearPendingBookingStorage();
          setPendingBooking(null);
          toast.success("Agendamento confirmado!");
          const data = await fetchClientSessionsWithPaymentCheck();
          setSessionsLoadError(null);
          setNextSession(
            pickHomeNextSession(data.nextSessions, attempt.sessionId),
          );
          return true;
        }

        if (isBookingAttemptFailed(attempt)) {
          clearPendingBookingStorage();
          setPendingBooking(null);
          return true;
        }

        if (shouldStopPolling()) {
          setPendingBooking(null);
          return true;
        }

        pollAsConfirming =
          pendingBookingBannerPhase(attempt) === "confirming";
        setPendingBooking(buildPendingBookingProps(attempt));
        return false;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return true;
        }
        if (!cancelled) setPendingBooking(null);
        return true;
      }
    };

    const loop = async () => {
      while (!shouldStopPolling()) {
        const done = await syncAttempt();
        if (done || shouldStopPolling()) break;
        const delayMs = pollAsConfirming
          ? nextPollDelayMsForConfirmation(pollIndex)
          : Math.min(8000, 3000 + pollIndex * 1000);
        try {
          await sleep(delayMs, abort.signal);
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") {
            break;
          }
          break;
        }
        pollIndex += 1;
      }
    };

    void loop();

    return () => {
      cancelled = true;
      abort.abort();
      unregisterPendingBookingPollAbort(abort);
    };
  }, [loading, user, retryCount, pendingResyncNonce]);

  const handlePendingBookingAction = React.useCallback(() => {
    router.push("/client-user/checkout/pending");
  }, [router]);

  const handleCancelPendingBooking = React.useCallback(() => {
    pendingBookingPollEpochRef.current += 1;
    abortActivePendingBookingPoll();
    const attemptId = readPendingBookingAttemptId();
    if (attemptId) {
      dismissPendingBookingLocally(attemptId);
    } else {
      clearPendingBookingStorage();
    }
    setPendingBooking(null);
    toast.message(
      "Você cancelou o agendamento, então não precisará fazer o pagamento.",
    );
  }, []);

  const handleRetrySessions = React.useCallback(() => {
    setSessionsLoadError(null);
    setRetryCount((n) => n + 1);
  }, []);

  const reloadNextSession = React.useCallback(async () => {
    const data = await fetchClientSessionsWithPaymentCheck();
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
        onCancelPendingBooking={handleCancelPendingBooking}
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