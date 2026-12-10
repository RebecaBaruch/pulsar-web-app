"use client";

import React from "react";
import { clientCardClass, ClientPageShell } from "@/components/ClientPage";
import SessionsHeader, { ActiveTab } from "../components/SessionsHeader";
import NextSessionsList from "../components/NextSessionsList";
import HistorySessionsList from "../components/HistorySessionsList";
import SessionsSkeleton from "../components/SessionsSkeleton";
import { NextSessionCardProps } from "../components/NextSessionsList/NextSessionCard";
import { HistorySessionCardProps } from "../components/HistorySessionsList/HistorySessionCard";

interface SessionsViewProps {
  loading: boolean;
  loadError?: string | null;
  onRetry?: () => void;
  onCancelSession?: (sessionId: string) => void;
  cancellingSessionId?: string | null;
  nextSessions: NextSessionCardProps[];
  historySessions: HistorySessionCardProps[];
}

export default function SessionsView({
  loading,
  loadError = null,
  onRetry,
  onCancelSession,
  cancellingSessionId = null,
  nextSessions,
  historySessions,
}: SessionsViewProps) {
  const [activeTab, setActiveTab] = React.useState<ActiveTab>("next");

  const nextContent = loading ? (
    <SessionsSkeleton />
  ) : (
    <NextSessionsList
      sessions={nextSessions}
      loadError={loadError}
      onRetry={onRetry}
      onCancelSession={onCancelSession}
      cancellingSessionId={cancellingSessionId}
    />
  );

  const historyContent = loading ? (
    <SessionsSkeleton />
  ) : (
    <HistorySessionsList
      sessions={historySessions}
      loadError={loadError}
      onRetry={onRetry}
    />
  );

  return (
    <ClientPageShell contentClassName="flex flex-col gap-4">
      <SessionsHeader activeTab={activeTab} setActiveTab={setActiveTab} />

      <div
        className={`${clientCardClass} overflow-x-hidden p-4 transition-all duration-300 ease-in-out motion-reduce:transition-none md:p-5`}
      >
        <div
          id="sessions-panel-next"
          role="tabpanel"
          aria-labelledby="sessions-tab-next"
          hidden={activeTab !== "next"}
          tabIndex={activeTab === "next" ? 0 : undefined}
        >
          {nextContent}
        </div>
        <div
          id="sessions-panel-history"
          role="tabpanel"
          aria-labelledby="sessions-tab-history"
          hidden={activeTab !== "history"}
          tabIndex={activeTab === "history" ? 0 : undefined}
        >
          {historyContent}
        </div>
      </div>
    </ClientPageShell>
  );
}