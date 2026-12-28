"use client";

import React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import { clientCardClass } from "@/components/ClientPage";
import SessionMoreActionsMenu from "@/components/SessionMoreActionsMenu";
import SessionStatusBadge from "@/components/SessionStatusBadge";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendar,
  faCalendarDays,
  faClock,
  faMessage,
} from "@fortawesome/free-solid-svg-icons";
import { contactWhatsappUtil } from "@/utils/contact-whatsapp";
import { RoutesUrls } from "@/utils/enum/routes-url";
import type { SpecialistNextSession } from "@/app/specialist-user/services/specialistApi";

function formatSpecialistDaysUntil(daysCount: number): string {
  if (daysCount <= 0) return "Hoje";
  if (daysCount === 1) return "Amanhã • Em 1 dia";
  return `Em ${daysCount} dias`;
}

function daysUntilBadgeClass(daysCount: number): string {
  if (daysCount === 1) return "bg-yellow-100 text-yellow-700";
  if (daysCount <= 0) return "bg-green-100 text-green-900";
  return "bg-blue-100 text-blue";
}

type SpecialistNextSessionCardProps = {
  session: SpecialistNextSession;
  timeZoneLabel?: string;
};

export default function SpecialistNextSessionCard({
  session,
  timeZoneLabel = "Horário de Brasília",
}: SpecialistNextSessionCardProps) {
  const router = useRouter();
  const headingId = React.useId();
  const firstName = session.name ? session.name.trim().split(" ")[0] : "";

  const moreActionsItems = React.useMemo(
    () => [
      {
        key: "schedule",
        label: "Ver na agenda",
        icon: faCalendarDays,
        onClick: () => router.push(RoutesUrls.SPECIALIST_SCHEDULE),
      },
    ],
    [router],
  );

  return (
    <section
      aria-labelledby={headingId}
      className={`${clientCardClass} w-full overflow-visible p-3.5 shadow-md-gray-light md:p-4`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <h2
          id={headingId}
          className="text-base font-semibold text-gray-darkest md:text-lg"
        >
          Sua próxima sessão
        </h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold md:px-3 md:py-1 md:text-xs ${daysUntilBadgeClass(session.daysCount)}`}
        >
          {formatSpecialistDaysUntil(session.daysCount)}
        </span>
      </div>

      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-gray-darkest md:text-base">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <FontAwesomeIcon icon={faCalendar} className="text-blue" />
            {session.sessionDate}
          </span>
          <span className="text-gray-300" aria-hidden>
            •
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FontAwesomeIcon icon={faClock} className="text-blue" />
            {session.sessionTime}
          </span>
        </div>
        <span className="text-xs text-gray-500">{timeZoneLabel}</span>
      </div>

      <div className="flex flex-col gap-4 rounded-lg border border-gray-100 bg-slate-50/90 p-3.5 md:flex-row md:items-center md:justify-between md:gap-4 md:p-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-blue-100 shadow-sm">
            {session.profilePictureUrl ? (
              <Image
                src={session.profilePictureUrl}
                alt={session.name}
                width={44}
                height={44}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-base font-semibold text-blue">
                {session.name ? session.name.charAt(0).toUpperCase() : "?"}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-base font-semibold leading-tight text-gray-darkest">
                {session.name}
              </p>
              <SessionStatusBadge status={session.sessionStatus} />
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center md:w-auto md:shrink-0">
          <SessionMoreActionsMenu
            items={moreActionsItems}
            className="w-full sm:w-auto sm:min-w-[9.5rem]"
          />
          <PrimaryButton
            color="blue"
            size="md"
            icon={faMessage}
            text={`Conversar com ${firstName}`}
            fullWidth={false}
            onClick={() =>
              contactWhatsappUtil(
                session.phoneNumber,
                "Olá, podemos conversar sobre a próxima sessão?",
              )
            }
          />
        </div>
      </div>
    </section>
  );
}