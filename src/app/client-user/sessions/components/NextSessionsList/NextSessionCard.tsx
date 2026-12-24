import React from "react";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import SessionMoreActionsMenu from "@/components/SessionMoreActionsMenu";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import {
  faCalendar,
  faCalendarDays,
  faClock,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { openWhatsAppChat } from "../../utils/openWppChat";

export type NextSessionCardProps = {
  sessionId?: string;
  specialistId?: string;
  profilePic: string;
  specialistName: string;
  specialistType: string;
  credentialCode: string;
  specialistWpp: string;
  sessionDate: string;
  sessionTime: string;
  startTimeIso?: string;
  sessionStatus?: string;
  isPriority?: boolean;
};

type NextSessionCardComponentProps = NextSessionCardProps & {
  onCancel?: (sessionId: string) => void;
  onReschedule?: (sessionId: string) => void;
  cancelling?: boolean;
};

const actionButtonShellClass =
  "w-full min-h-11 md:w-auto [&_button]:min-h-11 md:[&_button]:w-auto md:[&_button]:min-w-[7.25rem]";

export default function NextSessionCard({
  sessionId,
  profilePic,
  specialistName,
  specialistType,
  credentialCode,
  specialistWpp,
  sessionDate,
  sessionTime,
  onCancel,
  onReschedule,
  cancelling = false,
}: NextSessionCardComponentProps) {
  const scheduleSummary = `${sessionDate}, ${sessionTime}`;
  const showMoreActions = Boolean(
    sessionId && (onCancel || onReschedule),
  );

  const handleChatClick = () => {
    openWhatsAppChat(specialistWpp, specialistName, sessionDate, sessionTime);
  };

  const moreActionsItems: React.ComponentProps<
    typeof SessionMoreActionsMenu
  >["items"] = [];

  if (showMoreActions && sessionId) {
    if (onReschedule) {
      moreActionsItems.push({
        key: "reschedule",
        label: "Reagendar",
        icon: faCalendarDays,
        onClick: () => onReschedule(sessionId),
      });
    }
    if (onCancel) {
      moreActionsItems.push({
        key: "cancel",
        label: cancelling ? "Cancelando…" : "Cancelar sessão",
        icon: faXmark,
        tone: "danger",
        disabled: cancelling,
        onClick: () => onCancel(sessionId),
      });
    }
  }

  return (
    <article
      className="rounded-lg border border-gray-light bg-white p-4 motion-reduce:transition-none"
      aria-label={`Próxima sessão com ${specialistName}, ${scheduleSummary}`}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <img
            src={profilePic}
            alt=""
            className="h-10 w-10 shrink-0 rounded-full object-cover"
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

        <div
          className={`grid w-full gap-2.5 min-[400px]:grid-cols-2 md:ml-auto md:w-auto md:min-w-[18rem] md:shrink-0 ${
            showMoreActions ? "" : "min-[400px]:grid-cols-1"
          }`}
        >
          {showMoreActions ? (
            <div className={`${actionButtonShellClass} relative z-10`}>
              <SessionMoreActionsMenu items={moreActionsItems} />
            </div>
          ) : null}
          <div className={actionButtonShellClass}>
            <PrimaryButton
              text="Conversar"
              icon={faWhatsapp}
              color="blue"
              size="sm"
              fullWidth
              onClick={handleChatClick}
            />
          </div>
        </div>
      </div>
    </article>
  );
}