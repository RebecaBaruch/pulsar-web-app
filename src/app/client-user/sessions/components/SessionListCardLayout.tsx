import React from "react";
import SessionStatusBadge from "@/components/SessionStatusBadge";
import { faCalendar, faClock } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export const sessionCardActionShellClass =
  "w-full min-h-11 md:w-auto [&_button]:min-h-11 md:[&_button]:w-auto md:[&_button]:min-w-[7.25rem]";

export function sessionCardActionsGridClass(twoColumns: boolean): string {
  const cols = twoColumns
    ? "min-[400px]:grid-cols-2 md:grid-cols-[auto_auto]"
    : "min-[400px]:grid-cols-1 md:grid-cols-1";

  return `grid w-full gap-2.5 md:inline-grid md:w-max md:justify-items-end ${cols}`;
}

type SessionListCardLayoutProps = {
  ariaLabel: string;
  sessionStatus?: string;
  statusContext: "upcoming" | "history";
  profilePic: string;
  specialistName: string;
  specialistType: string;
  credentialCode: string;
  sessionDate: string;
  sessionTime: string;
  actions: React.ReactNode;
};

export default function SessionListCardLayout({
  ariaLabel,
  sessionStatus,
  statusContext,
  profilePic,
  specialistName,
  specialistType,
  credentialCode,
  sessionDate,
  sessionTime,
  actions,
}: SessionListCardLayoutProps) {
  const statusBadge = (
    <SessionStatusBadge status={sessionStatus} context={statusContext} />
  );
  const hasStatusTag = Boolean(statusBadge);

  return (
    <article
      className={`rounded-lg border border-gray-light bg-white px-4 pb-4 motion-reduce:transition-none md:px-5 md:pb-5 ${
        hasStatusTag ? "pt-4 md:pt-5" : "pt-4"
      }`}
      aria-label={ariaLabel}
    >
      {hasStatusTag ? <div className="mb-3">{statusBadge}</div> : null}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <img
            src={profilePic}
            alt=""
            className="h-10 w-10 shrink-0 rounded-full object-cover md:h-11 md:w-11"
          />

          <div className="min-w-0 space-y-2">
            <div>
              <h3 className="text-sm font-semibold leading-snug text-gray-darkest md:text-base">
                {specialistName}
              </h3>
              <p className="mt-0.5 text-xs font-light text-gray-dark md:text-sm">
                {specialistType} • {credentialCode}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1 text-xs font-light text-gray-darkest md:text-sm">
                <FontAwesomeIcon
                  icon={faCalendar}
                  className="text-blue"
                  size="xs"
                  aria-hidden
                />
                {sessionDate}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-light text-gray-darkest md:text-sm">
                <FontAwesomeIcon
                  icon={faClock}
                  className="text-blue"
                  size="xs"
                  aria-hidden
                />
                <span>
                  <span className="sr-only">Horário: </span>
                  {sessionTime}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex w-full shrink-0 justify-stretch md:ml-auto md:w-auto md:justify-end">
          {actions}
        </div>
      </div>
    </article>
  );
}