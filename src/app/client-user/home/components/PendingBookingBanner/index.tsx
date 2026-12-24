"use client";

import React from "react";
import Image from "next/image";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import { clientCardClass } from "@/components/ClientPage";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { redirectToBookingPaymentUrl } from "@/utils/bookingAttempt";
import {
  faCalendar,
  faCheck,
  faClock,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";

export type PendingBookingPhase = "payment" | "confirming";

export type PendingBookingBannerProps = {
  specialistName: string;
  specialistRole?: string;
  profilePictureUrl?: string;
  sessionDate: string;
  sessionTime: string;
  timeZoneLabel?: string;
  phase: PendingBookingPhase;
  paymentUrl?: string | null;
  /** ISO — prazo da reserva (~15 min). */
  expiresAt?: string | null;
};

type PendingBookingBannerComponentProps = PendingBookingBannerProps & {
  onOpenPendingFlow: () => void;
};

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function useReservationCountdown(expiresAt?: string | null) {
  const [remainingMs, setRemainingMs] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!expiresAt) {
      setRemainingMs(null);
      return;
    }

    const update = () => {
      const ms = new Date(expiresAt).getTime() - Date.now();
      setRemainingMs(Math.max(0, ms));
    };

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt]);

  return remainingMs;
}

type StepState = "done" | "current" | "upcoming";

function BookingStepper({ phase }: { phase: PendingBookingPhase }) {
  const steps: { label: string; state: StepState }[] = [
    { label: "Reserva", state: "done" },
    {
      label: "Pagamento",
      state: phase === "payment" ? "current" : "done",
    },
    {
      label: "Confirmado",
      state: phase === "confirming" ? "current" : "upcoming",
    },
  ];

  return (
    <ol
      className="flex flex-wrap items-center gap-2 text-xs font-medium md:text-sm"
      aria-label="Progresso do agendamento"
    >
      {steps.map((step, index) => (
        <React.Fragment key={step.label}>
          <li className="flex items-center gap-1.5">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-bold md:h-7 md:w-7 md:text-xs ${
                step.state === "done"
                  ? "bg-green-500 text-white"
                  : step.state === "current"
                    ? "bg-amber-500 text-white"
                    : "bg-gray-light text-gray-dark"
              }`}
              aria-current={step.state === "current" ? "step" : undefined}
            >
              {step.state === "done" ? (
                <FontAwesomeIcon icon={faCheck} className="text-[0.6rem]" />
              ) : (
                index + 1
              )}
            </span>
            <span
              className={
                step.state === "upcoming"
                  ? "text-gray-dark"
                  : "text-gray-darkest"
              }
            >
              {step.label}
            </span>
          </li>
          {index < steps.length - 1 ? (
            <span
              className="hidden h-px w-4 bg-gray-light sm:block md:w-6"
              aria-hidden
            />
          ) : null}
        </React.Fragment>
      ))}
    </ol>
  );
}

export default function PendingBookingBanner({
  specialistName,
  specialistRole,
  profilePictureUrl,
  sessionDate,
  sessionTime,
  timeZoneLabel = "Horário de Brasília",
  phase,
  paymentUrl,
  expiresAt,
  onOpenPendingFlow,
}: PendingBookingBannerComponentProps) {
  const headingId = React.useId();
  const remainingMs = useReservationCountdown(
    phase === "payment" ? expiresAt : null,
  );
  const expired =
    phase === "payment" &&
    remainingMs !== null &&
    remainingMs <= 0 &&
    Boolean(expiresAt);

  const handlePay = () => {
    if (expired) return;
    if (redirectToBookingPaymentUrl(paymentUrl)) {
      return;
    }
    onOpenPendingFlow();
  };

  if (phase === "confirming") {
    return (
      <section
        aria-labelledby={headingId}
        aria-live="polite"
        className={`${clientCardClass} w-full border-l-4 border-l-amber-400 bg-white p-4 shadow-sm md:p-5`}
      >
        <ConfirmingPanel
          headingId={headingId}
          specialistName={specialistName}
          sessionDate={sessionDate}
          sessionTime={sessionTime}
          onOpenPendingFlow={onOpenPendingFlow}
        />
      </section>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      className={`${clientCardClass} w-full border-l-4 border-l-amber-400 bg-white p-4 shadow-sm md:p-5`}
    >
      <div className="flex flex-col gap-4 md:gap-5">
        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Pagamento pendente
          </p>
          <h2
            id={headingId}
            className="text-base font-semibold leading-snug text-gray-darkest md:text-lg"
          >
            Conclua o pagamento para garantir{" "}
            <span className="text-gray-darkest">
              {sessionDate} às {sessionTime}
            </span>
          </h2>
          <BookingStepper phase={phase} />
        </div>

        <div className="flex items-center gap-3 rounded-lg bg-gray-lightest/80 px-3 py-2.5 md:px-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-gray-light">
            {profilePictureUrl ? (
              <Image
                src={profilePictureUrl}
                alt=""
                width={40}
                height={40}
                className="h-full w-full object-cover"
                aria-hidden
              />
            ) : (
              <span className="text-sm font-semibold text-blue" aria-hidden>
                {specialistName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-gray-darkest">
              {specialistName}
            </p>
            {specialistRole ? (
              <p className="truncate text-xs text-gray-dark">{specialistRole}</p>
            ) : null}
          </div>
          <SessionScheduleAside
            sessionDate={sessionDate}
            sessionTime={sessionTime}
            timeZoneLabel={timeZoneLabel}
          />
        </div>

        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-dark sm:hidden">
          <span className="inline-flex items-center gap-1">
            <FontAwesomeIcon icon={faCalendar} className="text-blue" />
            {sessionDate}
          </span>
          <span className="inline-flex items-center gap-1">
            <FontAwesomeIcon icon={faClock} className="text-blue" />
            {sessionTime}
          </span>
        </p>

        {expiresAt && remainingMs !== null ? (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
              expired
                ? "bg-red-50 text-red-800"
                : remainingMs < 5 * 60_000
                  ? "bg-amber-50 text-amber-950"
                  : "bg-blue-50/80 text-gray-darkest"
            }`}
          >
            <span className="font-medium">
              {expired
                ? "Reserva expirada"
                : "Horário reservado — tempo restante"}
            </span>
            {!expired ? (
              <span className="font-mono text-base font-semibold tabular-nums">
                {formatCountdown(remainingMs)}
              </span>
            ) : (
              <span className="text-xs">
                Inicie um novo agendamento para escolher outro horário.
              </span>
            )}
          </div>
        ) : null}

        <p className="text-sm text-gray-dark">
          {expired
            ? "O pagamento não foi concluído a tempo e a reserva foi liberada."
            : "O horário só vira sessão confirmada depois que o pagamento for aprovado."}
        </p>

        {!expired ? (
          <PrimaryButton
            color="blue"
            size="md"
            text={
              paymentUrl ? "Continuar no pagamento" : "Abrir página de pagamento"
            }
            fullWidth
            onClick={handlePay}
          />
        ) : (
          <PrimaryButton
            color="gray"
            size="md"
            text="Agendar novamente"
            fullWidth
            onClick={() => {
              window.location.href = RoutesUrls.FIND_SPECIALIST;
            }}
          />
        )}
      </div>
    </section>
  );
}

function SessionScheduleAside({
  sessionDate,
  sessionTime,
  timeZoneLabel,
}: {
  sessionDate: string;
  sessionTime: string;
  timeZoneLabel: string;
}) {
  return (
    <div className="hidden shrink-0 flex-col items-end gap-0.5 text-right text-xs text-gray-dark sm:flex">
      <span className="inline-flex items-center gap-1 font-medium text-gray-darkest">
        <FontAwesomeIcon icon={faCalendar} className="text-blue text-[0.65rem]" />
        {sessionDate}
      </span>
      <span className="inline-flex items-center gap-1">
        <FontAwesomeIcon icon={faClock} className="text-blue text-[0.65rem]" />
        {sessionTime} · {timeZoneLabel}
      </span>
    </div>
  );
}

function ConfirmingPanel({
  headingId,
  specialistName,
  sessionDate,
  sessionTime,
  onOpenPendingFlow,
}: {
  headingId: string;
  specialistName: string;
  sessionDate: string;
  sessionTime: string;
  onOpenPendingFlow: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <BookingStepper phase="confirming" />
        <ConfirmingCopy
          headingId={headingId}
          specialistName={specialistName}
          sessionDate={sessionDate}
          sessionTime={sessionTime}
        />
      </div>
      <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
        <div className="flex items-center gap-2 text-sm text-gray-darkest">
          <FontAwesomeIcon
            icon={faSpinner}
            spin
            className="text-blue"
            aria-hidden
          />
          <span className="font-medium">Confirmando pagamento…</span>
        </div>
        <button
          type="button"
          className="text-left text-xs text-blue underline-offset-2 hover:underline sm:text-right"
          onClick={onOpenPendingFlow}
        >
          Está demorando? Ver detalhes
        </button>
      </div>
    </div>
  );
}

function ConfirmingCopy({
  headingId,
  specialistName,
  sessionDate,
  sessionTime,
}: {
  headingId: string;
  specialistName: string;
  sessionDate: string;
  sessionTime: string;
}) {
  return (
    <div>
      <h2 id={headingId} className="sr-only">
        Confirmando agendamento
      </h2>
      <p className="text-sm text-gray-dark">
        Quase lá — estamos criando sua sessão com{" "}
        <span className="font-semibold text-gray-darkest">{specialistName}</span>{" "}
        em{" "}
        <span className="font-semibold text-gray-darkest">
          {sessionDate} às {sessionTime}
        </span>
        .
      </p>
    </div>
  );
}