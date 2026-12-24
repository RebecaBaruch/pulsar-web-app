"use client";

import React from "react";
import NextSessionHeader from "@/components/NextSessionHeader";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import { TodayAgenda, TodayAgendaData } from "../components/TodayAgenda";
import NoNextSessionBanner from "../components/NoNextSessionBanner";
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
        <section className="rounded-lg border border-gray-200 bg-gray-50 p-8 text-center">
          <p className="font-medium text-gray-darkest">
            Não foi possível carregar o resumo da agenda
          </p>
          <p className="mt-2 text-sm text-gray-600">
            Tente novamente em instantes. Se o problema continuar, entre em contato
            com o suporte.
          </p>
          {onRetry ? (
            <div className="mt-4 flex justify-center">
              <PrimaryButton text="Tentar novamente" onClick={onRetry} />
            </div>
          ) : null}
        </section>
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
            <NoNextSessionBanner />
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
