"use client";
import React from "react";
import HistorySessionCard, {
  HistorySessionCardProps,
} from "./HistorySessionCard";
import EmptyStateScreen from "../EmptyStateScreen";
import SessionsLoadErrorScreen from "../SessionsLoadErrorScreen";
import SessionsSkeleton from "../SessionsSkeleton";

interface HistorySessionsListProps {
  sessions: HistorySessionCardProps[];
  loadError?: string | null;
  onRetry?: () => void;
}

export default function HistorySessionsList({
  sessions,
  loadError = null,
  onRetry,
}: HistorySessionsListProps) {
  if (!sessions) {
    return <SessionsSkeleton />;
  }
  if (loadError) {
    return (
      <SessionsLoadErrorScreen detail={loadError} onRetry={onRetry} />
    );
  }
  if (sessions.length === 0) {
    return <EmptyStateScreen type="history" />;
  }

  return (
    <div className="transition-all duration-300 ease-in-out motion-reduce:transition-none">
      <p className="sr-only">
        {sessions.length}{" "}
        {sessions.length === 1
          ? "atendimento no histórico"
          : "atendimentos no histórico"}
      </p>
      <ul className="flex flex-col gap-3 md:gap-4" role="list">
        {sessions.map((session: HistorySessionCardProps) => (
          <li key={session.sessionId ?? `${session.specialistId}-${session.sessionDate}-${session.sessionTime}`}>
            <HistorySessionCard {...session} />
          </li>
        ))}
      </ul>
    </div>
  );
}