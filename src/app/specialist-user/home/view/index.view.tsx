"use client";

import React from "react";
import NextSessionHeader from "@/components/NextSessionHeader";
import Tapume, { TAPUME_ERROR_DESCRIPTION } from "@/components/Tapume";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { TodayAgenda, TodayAgendaData } from "../components/TodayAgenda";
import { WeeklyOverview, WeeklyOverviewData } from "../components/WeeklyOverview";
import type { SpecialistNextSession } from "../../services/specialistApi";

export type HomeViewProps = {
  greeting: string;
  userFirstName: string;
  todayAgendaData: TodayAgendaData;
  weeklyOverviewData: WeeklyOverviewData;
  nextSession: SpecialistNextSession | null;
  loadError?: boolean;
  onRetry?: () => void;
};

export default function HomeView({
  greeting,
  userFirstName,
  todayAgendaData,
  weeklyOverviewData,
  nextSession,
  loadError = false,
  onRetry,
}: HomeViewProps) {
  return (
    <div className="flex flex-col w-full gap-6">
      <div className="flex flex-col">
        <h1 className="text-xl md:text-2xl font-bold text-black">
          {greeting}, {userFirstName}! 👋
        </h1>
        <p className="text-xs md:text-sm text-gray-500">
          Confira como está sua agenda para hoje e os próximos dias.
        </p>
      </div>

      {loadError ? (
        <Tapume
          variant="error"
          title="Não foi possível carregar o resumo da agenda"
          description={TAPUME_ERROR_DESCRIPTION}
          action={
            onRetry
              ? { label: "Tentar novamente", onClick: onRetry }
              : undefined
          }
        />
      ) : (
        <>
          {nextSession ? (
            <NextSessionHeader
              profilePictureUrl={nextSession.profilePictureUrl}
              name={nextSession.name}
              description={nextSession.description}
              phoneNumber={nextSession.phoneNumber}
              daysCount={nextSession.daysCount}
              sessionDate={nextSession.sessionDate}
              sessionTime={nextSession.sessionTime}
            />
          ) : (
            <Tapume
              variant="empty"
              title="Nenhuma sessão agendada"
              description="Quando houver atendimentos, sua próxima sessão aparece aqui."
              action={{
                label: "Ver agenda",
                href: RoutesUrls.SPECIALIST_SCHEDULE,
              }}
            />
          )}

          <div className="flex flex-col md:flex-row gap-4">
            <TodayAgenda data={todayAgendaData} />
            <WeeklyOverview data={weeklyOverviewData} />
          </div>
        </>
      )}
    </div>
  );
}
