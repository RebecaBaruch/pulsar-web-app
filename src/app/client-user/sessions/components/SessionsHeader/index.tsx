"use client";

import { ClientPageHeader } from "@/components/ClientPage";
import { faCalendar, faClock } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from "react";

export type ActiveTab = "next" | "history";

type SessionsHeaderProps = {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
};

const tabs: {
  key: ActiveTab;
  label: string;
  icon: typeof faCalendar;
}[] = [
  { key: "next", label: "Próximas sessões", icon: faCalendar },
  { key: "history", label: "Histórico", icon: faClock },
];

export default function SessionsHeader({
  activeTab,
  setActiveTab,
}: SessionsHeaderProps) {
  return (
    <header className="flex w-full shrink-0 flex-col gap-4 border-b border-gray-light pb-0">
      <ClientPageHeader
        title="Minhas Sessões"
        description="Veja suas sessões agendadas e o histórico de atendimentos."
      />
      <p id="sessions-page-desc" className="sr-only">
        Use as abas para alternar entre próximas sessões e histórico de
        atendimentos.
      </p>

      <div
        className="flex w-full gap-1 rounded-lg border border-gray-light bg-gray-light p-1 md:inline-flex md:w-fit"
        role="tablist"
        aria-label="Filtrar sessões"
        aria-describedby="sessions-page-desc"
      >
        {tabs.map((tab, index) => {
          const isActive = activeTab === tab.key;
          const panelId =
            tab.key === "next"
              ? "sessions-panel-next"
              : "sessions-panel-history";

          const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
            if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
            event.preventDefault();
            const offset = event.key === "ArrowRight" ? 1 : -1;
            const nextTab = tabs[index + offset];
            if (nextTab) setActiveTab(nextTab.key);
          };

          return (
            <button
              key={tab.key}
              id={`sessions-tab-${tab.key}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={panelId}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActiveTab(tab.key)}
              onKeyDown={handleKeyDown}
              className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-3 py-2.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue focus-visible:ring-offset-2 motion-reduce:transition-none md:flex-none md:px-4 md:py-3 md:text-sm ${
                isActive
                  ? "bg-white text-blue shadow-sm"
                  : "text-gray hover:text-gray-darkest"
              }`}
            >
              <FontAwesomeIcon
                icon={tab.icon}
                className={`text-sm ${isActive ? "text-blue" : "text-gray"}`}
                aria-hidden
              />
              {tab.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}