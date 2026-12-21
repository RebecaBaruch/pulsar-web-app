"use client";
import React from "react";
import NextSessionCard, { NextSessionCardProps } from "./NextSessionCard";
import EmptyStateScreen from "../EmptyStateScreen";
import SessionsLoadErrorScreen from "../SessionsLoadErrorScreen";
import SessionsSkeleton from "../SessionsSkeleton";

interface NextSessionsListProps {
  sessions: NextSessionCardProps[];
  loadError?: string | null;
  onRetry?: () => void;
  onCancelSession?: (sessionId: string) => void;
  onRescheduleSession?: (sessionId: string) => void;
  cancellingSessionId?: string | null;
}

export default function NextSessionsList({
  sessions,
  loadError = null,
  onRetry,
  onCancelSession,
  onRescheduleSession,
  cancellingSessionId = null,
}: NextSessionsListProps) {
  if (!sessions) {
    return <SessionsSkeleton />;
  }
  if (loadError) {
    return (
      <SessionsLoadErrorScreen detail={loadError} onRetry={onRetry} />
    );
  }
  if (sessions.length === 0) {
    return <EmptyStateScreen type="next" />;
  }

  return (
    <div className="transition-all duration-300 ease-in-out motion-reduce:transition-none">
      <ul className="flex flex-col gap-3 md:gap-4" role="list">
        {sessions.map((session: NextSessionCardProps) => (
          <li
            key={
              session.sessionId ??
              `${session.specialistId}-${session.startTimeIso ?? session.sessionDate}-${session.sessionTime}`
            }
          >
            <NextSessionCard
              {...session}
              onCancel={onCancelSession}
              onReschedule={onRescheduleSession}
              cancelling={cancellingSessionId === session.sessionId}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
