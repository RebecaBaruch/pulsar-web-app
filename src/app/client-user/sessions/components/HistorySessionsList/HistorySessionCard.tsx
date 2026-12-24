import React from "react";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import SecondaryButton from "@/components/Buttons/SecondaryButton";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { buildEvaluationPath } from "@/app/client-user/evaluation/utils/query";
import { useRouter } from "next/navigation";
import type { HistoryReviewState } from "@/app/client-user/services/sessionReview";
import { faCheckCircle } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import SessionListCardLayout, {
  sessionCardActionShellClass,
  sessionCardActionsGridClass,
} from "../SessionListCardLayout";

export type HistorySessionCardProps = {
  sessionId?: string;
  specialistId: string;
  profilePic: string;
  specialistName: string;
  specialistType: string;
  specialistWpp: string;
  credentialCode: string;
  sessionDate: string;
  sessionTime: string;
  sessionStatus?: string;
  reviewState?: HistoryReviewState;
  reviewUnavailableMessage?: string;
  /** @deprecated use reviewState */
  canReview?: boolean;
  /** @deprecated use reviewState */
  showReviewButton?: boolean;
  /** @deprecated use reviewState */
  canSubmitReview?: boolean;
};

const actionCellClass =
  "flex min-h-11 min-w-0 w-full items-center md:w-auto";

function resolveReviewState(props: HistorySessionCardProps): HistoryReviewState {
  if (props.reviewState) return props.reviewState;

  const { showReviewButton, canSubmitReview, canReview } = props;
  const show = showReviewButton ?? canReview;
  const canSubmit = canSubmitReview ?? canReview;

  if (show && canSubmit) return "actionable";
  if (show && !canSubmit) return "unavailable";
  return "hidden";
}

function HistoryReviewActionSlot({
  reviewState,
  reviewUnavailableMessage,
  onReview,
}: {
  reviewState: HistoryReviewState;
  reviewUnavailableMessage?: string;
  onReview: () => void;
}) {
  if (reviewState === "hidden") return null;

  if (reviewState === "submitted") {
    return (
      <div className={`${actionCellClass} justify-start px-0.5 md:px-1`}>
        <p
          className="flex items-center gap-1.5 text-xs font-medium text-green-dark md:text-sm"
          role="status"
        >
          <FontAwesomeIcon
            icon={faCheckCircle}
            className="shrink-0 text-green"
            aria-hidden
          />
          <span className="leading-tight">Avaliação enviada</span>
        </p>
      </div>
    );
  }

  const isDisabled = reviewState === "unavailable";
  const unavailableHintId = React.useId();

  return (
    <div className={`${actionCellClass} ${sessionCardActionShellClass}`}>
      {isDisabled && reviewUnavailableMessage ? (
        <span id={unavailableHintId} className="sr-only">
          {reviewUnavailableMessage}
        </span>
      ) : null}
      <SecondaryButton
        text="Avaliar"
        color="blue"
        size="compact"
        fullWidth
        isDisabled={isDisabled}
        onClick={isDisabled ? undefined : onReview}
        aria-describedby={
          isDisabled && reviewUnavailableMessage ? unavailableHintId : undefined
        }
      />
    </div>
  );
}

function HistorySessionActions({
  reviewState,
  reviewUnavailableMessage,
  onReview,
  onBookAgain,
}: {
  reviewState: HistoryReviewState;
  reviewUnavailableMessage?: string;
  onReview: () => void;
  onBookAgain: () => void;
}) {
  const showReviewSlot = reviewState !== "hidden";

  if (!showReviewSlot) {
    return (
      <div className={sessionCardActionsGridClass(false)}>
        <div className={sessionCardActionShellClass}>
          <PrimaryButton
            text="Nova sessão"
            color="blue"
            size="compact"
            fullWidth
            onClick={onBookAgain}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={sessionCardActionsGridClass(true)}>
      <HistoryReviewActionSlot
        reviewState={reviewState}
        reviewUnavailableMessage={reviewUnavailableMessage}
        onReview={onReview}
      />
      <div className={`${actionCellClass} ${sessionCardActionShellClass}`}>
        <PrimaryButton
          text="Nova sessão"
          color="blue"
          size="compact"
          fullWidth
          onClick={onBookAgain}
        />
      </div>
    </div>
  );
}

export default function HistorySessionCard(props: HistorySessionCardProps) {
  const router = useRouter();
  const {
    profilePic,
    specialistName,
    specialistType,
    credentialCode,
    specialistId,
    sessionDate,
    sessionTime,
    sessionStatus,
    reviewUnavailableMessage,
  } = props;

  const reviewState = resolveReviewState(props);
  const scheduleSummary = `${sessionDate}, ${sessionTime}`;

  const handleReviewClick = () => {
    router.push(
      buildEvaluationPath({
        specialistId,
        name: specialistName,
        role: specialistType,
        credentialCode,
        photoUrl: profilePic,
      }),
    );
  };

  const handleBookAgain = () => {
    router.push(`${RoutesUrls.SPECIALIST_DETAILS}/${specialistId}`);
  };

  return (
    <SessionListCardLayout
      ariaLabel={`Atendimento com ${specialistName}, ${scheduleSummary}`}
      sessionStatus={sessionStatus}
      statusContext="history"
      profilePic={profilePic}
      specialistName={specialistName}
      specialistType={specialistType}
      credentialCode={credentialCode}
      sessionDate={sessionDate}
      sessionTime={sessionTime}
      actions={
        <HistorySessionActions
          reviewState={reviewState}
          reviewUnavailableMessage={reviewUnavailableMessage}
          onReview={handleReviewClick}
          onBookAgain={handleBookAgain}
        />
      }
    />
  );
}