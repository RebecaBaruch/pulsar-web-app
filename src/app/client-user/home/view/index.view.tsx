"use client";

import React from "react";
import NextSessionHeader from "../../../../components/NextSessionHeader";
import { ClientPageShell } from "@/components/ClientPage";
import MySessions from "../components/MySessions";
import SpecialistsSection from "../components/SpecialistsSection";
import HomeSkeleton from "../components/HomeSkeleton";
import { Skeleton } from "@/components/Skeleton";
import NoSessionHeader from "../components/NoSessionHeader";
import NextSessionLoadErrorHeader from "../components/NextSessionLoadErrorHeader";
import PendingBookingBanner, {
  type PendingBookingBannerProps,
} from "../components/PendingBookingBanner";

interface HomeViewProps {
  loading?: boolean;
  userName?: string;
  sessionsLoading?: boolean;
  sessionsLoadError?: string | null;
  onRetrySessions?: () => void;
  nextSession?: {
    sessionId?: string;
    profilePictureUrl?: string;
    name: string;
    description: string;
    phoneNumber: string;
    daysCount: number;
    sessionTime: string;
    sessionDate: string;
    sessionStatus?: string;
  } | null;
  onCancelSession?: (sessionId: string) => void;
  onRescheduleSession?: (sessionId: string) => void;
  cancellingSessionId?: string | null;
  pendingBooking?: PendingBookingBannerProps | null;
  onPendingBookingAction?: () => void;
  onCancelPendingBooking?: () => void;
}

export default function HomeView({
  loading,
  userName,
  sessionsLoading,
  sessionsLoadError = null,
  onRetrySessions,
  nextSession,
  onCancelSession,
  onRescheduleSession,
  cancellingSessionId = null,
  pendingBooking = null,
  onPendingBookingAction,
  onCancelPendingBooking,
}: HomeViewProps) {
  if (loading) {
    return <HomeSkeleton />;
  }

  return (
    <ClientPageShell width="wide" contentClassName="gap-12">
      <div className="flex w-full flex-col gap-4 md:gap-6">
        <h1 className="text-2xl font-semibold text-gray-darkest">
          Olá, {userName} 👋
        </h1>

        {pendingBooking ? (
          <PendingBookingBanner
            {...pendingBooking}
            onOpenPendingFlow={onPendingBookingAction ?? (() => {})}
            onCancel={onCancelPendingBooking}
          />
        ) : null}

        {sessionsLoading ? (
          <Skeleton className="h-32 w-full rounded-lg" />
        ) : sessionsLoadError ? (
          <NextSessionLoadErrorHeader
            detail={sessionsLoadError}
            onRetry={onRetrySessions}
          />
        ) : nextSession ? (
          <NextSessionHeader
            sessionId={nextSession.sessionId}
            profilePictureUrl={nextSession.profilePictureUrl}
            name={nextSession.name}
            description={nextSession.description}
            phoneNumber={nextSession.phoneNumber}
            daysCount={nextSession.daysCount}
            sessionDate={nextSession.sessionDate}
            sessionTime={nextSession.sessionTime}
            sessionStatus={nextSession.sessionStatus}
            onCancelSession={onCancelSession}
            onRescheduleSession={onRescheduleSession}
            cancelling={cancellingSessionId === nextSession.sessionId}
          />
        ) : pendingBooking ? null : (
          <NoSessionHeader />
        )}

        <div className="border-t border-gray-100 pt-1 md:pt-0 md:border-t-0">
          <MySessions />
        </div>
      </div>
      <SpecialistsSection />
    </ClientPageShell>
  );
}
