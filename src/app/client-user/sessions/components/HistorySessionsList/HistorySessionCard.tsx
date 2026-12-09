import React from "react";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import SecondaryButton from "@/components/Buttons/SecondaryButton";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { buildEvaluationPath } from "@/app/client-user/evaluation/utils/query";
import { useRouter } from "next/navigation";
import type { HistoryReviewState } from "@/app/client-user/services/sessionReview";
import {
  faCalendar,
  faCheckCircle,
  faClock,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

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
  "flex min-h-11 min-w-0 flex-1 items-center md:flex-initial";

const actionButtonShellClass =
  "w-full min-h-11 md:w-auto [&_button]:min-h-11 md:[&_button]:w-auto md:[&_button]:min-w-[7.25rem]";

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
    <div className={`${actionCellClass} ${actionButtonShellClass}`}>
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
      <div
        className={`${actionButtonShellClass} flex w-full justify-stretch md:ml-auto md:w-auto md:justify-end`}
      >
        <PrimaryButton
          text="Nova sessão"
          color="blue"
          size="compact"
          fullWidth
          onClick={onBookAgain}
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-h-11 flex-col gap-2 min-[400px]:flex-row min-[400px]:items-stretch md:ml-auto md:w-auto md:shrink-0 md:items-center md:justify-end">
      <HistoryReviewActionSlot
        reviewState={reviewState}
        reviewUnavailableMessage={reviewUnavailableMessage}
        onReview={onReview}
      />
      <div className={`${actionCellClass} ${actionButtonShellClass}`}>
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
    <article
      className="rounded-lg border border-gray-light bg-white p-4 motion-reduce:transition-none"
      aria-label={`Atendimento com ${specialistName}, ${scheduleSummary}`}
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

        <HistorySessionActions
          reviewState={reviewState}
          reviewUnavailableMessage={reviewUnavailableMessage}
          onReview={handleReviewClick}
          onBookAgain={handleBookAgain}
        />
      </div>
    </article>
  );
}