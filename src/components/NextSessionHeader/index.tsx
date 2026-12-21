"use client";

import React from "react";
import Image from "next/image";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import { clientCardClass } from "@/components/ClientPage";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import SessionMoreActionsMenu from "@/components/SessionMoreActionsMenu";
import {
  faCalendar,
  faCalendarDays,
  faCircleCheck,
  faClock,
  faMessage,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { contactWhatsappUtil } from "@/utils/contact-whatsapp";
import { normalizeSessionStatus } from "@/app/client-user/services/sessionReview";

type NextSessionHeaderProps = {
  profilePictureUrl?: string;
  name: string;
  description: string;
  phoneNumber: string;
  daysCount: number;
  sessionTime: string;
  sessionDate: string;
  timeZoneLabel?: string;
  sessionStatus?: string;
  sessionId?: string;
  onCancelSession?: (sessionId: string) => void;
  onRescheduleSession?: (sessionId: string) => void;
  cancelling?: boolean;
};

function formatDaysUntil(daysCount: number): string {
  if (daysCount <= 0) return "Hoje";
  if (daysCount === 1) return "Em 1 dia";
  return `Em ${daysCount} dias`;
}

function SessionStatusBadge({ status }: { status?: string }) {
  const normalized = normalizeSessionStatus(status);

  if (normalized === "AWAITING_PAYMENT") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
        Aguardando pagamento
      </span>
    );
  }

  if (normalized === "SCHEDULING") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue">
        Agendando
      </span>
    );
  }

  if (normalized === "CONFIRMED" || !status) {
    return null;
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">
      <FontAwesomeIcon icon={faCircleCheck} className="text-[0.7rem]" />
      Confirmada
    </span>
  );
}

export default function NextSessionHeader({
  profilePictureUrl,
  name,
  description,
  phoneNumber,
  daysCount,
  sessionTime,
  sessionDate,
  timeZoneLabel = "Horário de Brasília",
  sessionStatus,
  sessionId,
  onCancelSession,
  onRescheduleSession,
  cancelling = false,
}: NextSessionHeaderProps) {
  const firstName = name ? name.trim().split(" ")[0] : "";
  const showMoreActions = Boolean(
    sessionId && (onCancelSession || onRescheduleSession),
  );

  const moreActionsItems = React.useMemo(() => {
    if (!sessionId) return [];
    const items = [];
    if (onRescheduleSession) {
      items.push({
        key: "reschedule",
        label: "Reagendar",
        icon: faCalendarDays,
        onClick: () => onRescheduleSession(sessionId),
      });
    }
    if (onCancelSession) {
      items.push({
        key: "cancel",
        label: cancelling ? "Cancelando…" : "Cancelar sessão",
        icon: faXmark,
        tone: "danger" as const,
        disabled: cancelling,
        onClick: () => onCancelSession(sessionId),
      });
    }
    return items;
  }, [
    cancelling,
    onCancelSession,
    onRescheduleSession,
    sessionId,
  ]);
  const statusBadge = <SessionStatusBadge status={sessionStatus} />;

  const headingId = React.useId();

  return (
    <section
      aria-labelledby={headingId}
      className={`${clientCardClass} w-full overflow-visible p-5 shadow-md-gray-light md:p-6`}
    >
      <div className="flex flex-col gap-5 md:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id={headingId}
            className="text-base font-semibold text-gray-darkest md:text-lg"
          >
            Sua próxima sessão
          </h2>
          <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue">
            {formatDaysUntil(daysCount)}
          </span>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-darkest md:text-base">
            <FontAwesomeIcon icon={faCalendar} className="text-blue" />
            {sessionDate}
          </span>
          <span
            className="hidden h-4 w-px bg-gray-light sm:block"
            aria-hidden
          />
          <span className="inline-flex items-center gap-2 text-sm font-medium text-gray-darkest md:text-base">
            <FontAwesomeIcon icon={faClock} className="text-blue" />
            {sessionTime}
          </span>
          <span className="text-xs text-gray-dark sm:ml-auto">
            {timeZoneLabel}
          </span>
        </div>

        <div className="flex items-start gap-3.5 rounded-lg bg-blue-100/80 p-4 md:p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-white shadow-sm md:h-12 md:w-12">
            {profilePictureUrl ? (
              <Image
                src={profilePictureUrl}
                alt={name}
                width={48}
                height={48}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-base font-semibold text-blue">
                {name ? name.charAt(0).toUpperCase() : "U"}
              </span>
            )}
          </div>

          <div className="min-w-0 flex flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-base font-semibold leading-tight text-gray-darkest">
                {name}
              </p>
              {statusBadge}
            </div>
            {description ? (
              <p className="text-xs leading-relaxed text-gray-dark md:text-sm">
                {description}
              </p>
            ) : null}
          </div>
        </div>

        <div
          className={`grid gap-2.5 pt-0.5 ${
            showMoreActions ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
          }`}
        >
          {showMoreActions ? (
            <SessionMoreActionsMenu items={moreActionsItems} />
          ) : null}
          <PrimaryButton
            color="blue"
            size="md"
            icon={faMessage}
            text={`Conversar com ${firstName}`}
            fullWidth
            onClick={() =>
              contactWhatsappUtil(
                phoneNumber,
                "Olá, podemos conversar sobre a próxima sessão?",
              )
            }
          />
        </div>
      </div>
    </section>
  );
}