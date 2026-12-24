import React from "react";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import SessionMoreActionsMenu from "@/components/SessionMoreActionsMenu";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import {
  faCalendarDays,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { openWhatsAppChat } from "../../utils/openWppChat";
import { isSessionAwaitingPayment } from "@/components/SessionStatusBadge";
import { useRouter } from "next/navigation";
import SessionListCardLayout, {
  sessionCardActionShellClass,
  sessionCardActionsGridClass,
} from "../SessionListCardLayout";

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

export default function NextSessionCard({
  sessionId,
  profilePic,
  specialistName,
  specialistType,
  credentialCode,
  specialistWpp,
  sessionDate,
  sessionTime,
  sessionStatus,
  onCancel,
  onReschedule,
  cancelling = false,
}: NextSessionCardComponentProps) {
  const router = useRouter();
  const scheduleSummary = `${sessionDate}, ${sessionTime}`;
  const awaitingPayment = isSessionAwaitingPayment(sessionStatus);
  const showMoreActions = Boolean(
    sessionId && !awaitingPayment && (onCancel || onReschedule),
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

  const actions = (
    <div className={sessionCardActionsGridClass(showMoreActions)}>
      {showMoreActions ? (
        <div className={`${sessionCardActionShellClass} relative z-10`}>
          <SessionMoreActionsMenu items={moreActionsItems} />
        </div>
      ) : null}
      <div className={sessionCardActionShellClass}>
        {awaitingPayment ? (
          <PrimaryButton
            text="Concluir pagamento"
            color="blue"
            size="sm"
            fullWidth
            onClick={() => router.push("/client-user/checkout/pending")}
          />
        ) : (
          <PrimaryButton
            text="Conversar"
            icon={faWhatsapp}
            color="blue"
            size="sm"
            fullWidth
            onClick={handleChatClick}
          />
        )}
      </div>
    </div>
  );

  return (
    <SessionListCardLayout
      ariaLabel={`Próxima sessão com ${specialistName}, ${scheduleSummary}`}
      sessionStatus={sessionStatus}
      statusContext="upcoming"
      profilePic={profilePic}
      specialistName={specialistName}
      specialistType={specialistType}
      credentialCode={credentialCode}
      sessionDate={sessionDate}
      sessionTime={sessionTime}
      actions={actions}
    />
  );
}