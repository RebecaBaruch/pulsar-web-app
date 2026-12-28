"use client";

import React from "react";
import Image from "next/image";
import { ClientPageShell } from "@/components/ClientPage";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendar,
  faCheck,
  faClock,
} from "@fortawesome/free-solid-svg-icons";
import {
  buildPendingBookingScheduleLine,
  buildPendingBookingScheduleParts,
} from "@/app/client-user/home/components/PendingBookingBanner";

export type CheckoutFlowLoadingVariant =
  | "preparing-link"
  | "opening-gateway"
  | "confirming-payment";

type CheckoutFlowLoadingScreenProps = {
  variant: CheckoutFlowLoadingVariant;
  statusLine: string;
  specialistName?: string;
  specialistRole?: string;
  specialistPhotoUrl?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  timeZone?: string;
};

const VARIANT_COPY: Record<
  CheckoutFlowLoadingVariant,
  { eyebrow: string; title: string }
> = {
  "preparing-link": {
    eyebrow: "Quase lá",
    title: "Preparando o pagamento",
  },
  "opening-gateway": {
    eyebrow: "Redirecionando",
    title: "Abrindo o pagamento seguro",
  },
  "confirming-payment": {
    eyebrow: "Último passo",
    title: "Confirmando seu agendamento",
  },
};

type StepId = "reserve" | "pay" | "confirm";

function stepState(
  step: StepId,
  variant: CheckoutFlowLoadingVariant,
): "done" | "active" | "upcoming" {
  const activeStep: StepId =
    variant === "confirming-payment" ? "confirm" : "pay";

  const order: StepId[] = ["reserve", "pay", "confirm"];
  const activeIdx = order.indexOf(activeStep);
  const idx = order.indexOf(step);

  if (idx < activeIdx) return "done";
  if (idx === activeIdx) return "active";
  return "upcoming";
}

function StepNode({ state }: { state: "done" | "active" | "upcoming" }) {
  if (state === "done") {
    return (
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500 text-white shadow-sm">
        <FontAwesomeIcon icon={faCheck} className="text-sm" aria-hidden />
      </span>
    );
  }
  if (state === "active") {
    return (
      <span className="relative flex h-9 w-9 items-center justify-center">
        <span
          className="absolute inset-0 animate-ping rounded-full bg-blue-200 opacity-50 motion-reduce:animate-none"
          aria-hidden
        />
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-blue-500 bg-blue-50 ring-4 ring-blue-100">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" aria-hidden />
        </span>
      </span>
    );
  }
  return (
    <span
      className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-gray-200 bg-gray-50 text-xs font-semibold text-gray-400"
      aria-hidden
    >
      ···
    </span>
  );
}

export default function CheckoutFlowLoadingScreen({
  variant,
  statusLine,
  specialistName,
  specialistRole,
  specialistPhotoUrl,
  appointmentDate,
  appointmentTime,
  timeZone,
}: CheckoutFlowLoadingScreenProps) {
  const { eyebrow, title } = VARIANT_COPY[variant];
  const scheduleLine = buildPendingBookingScheduleLine(
    appointmentDate,
    appointmentTime,
    timeZone,
  );
  const scheduleParts = buildPendingBookingScheduleParts(
    appointmentDate,
    appointmentTime,
    timeZone,
  );
  const showAppointment =
    Boolean(specialistName) &&
    scheduleLine !== "—" &&
    Boolean(appointmentDate && appointmentTime);

  const steps: { id: StepId; label: string }[] = [
    { id: "reserve", label: "Reserva" },
    { id: "pay", label: "Pagamento" },
    { id: "confirm", label: "Confirmado" },
  ];

  return (
    <ClientPageShell width="narrow" contentClassName="gap-6">
      <div
        className="flex min-h-[min(32rem,calc(100dvh-14rem))] flex-col justify-center"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-md">
          <div
            className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-blue-400 to-emerald-400"
            aria-hidden
          />

          <div className="flex flex-col gap-6 p-6 md:p-8">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                {eyebrow}
              </p>
              <h1 className="mt-1 text-xl font-semibold text-gray-darkest md:text-2xl">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                {statusLine}
              </p>
            </div>

            <div className="relative px-2">
              <div
                className="absolute left-[18%] right-[18%] top-[1.125rem] h-0.5 bg-gray-200"
                aria-hidden
              />
              <ol className="relative flex items-start justify-between gap-2">
                {steps.map((step) => {
                  const state = stepState(step.id, variant);
                  return (
                    <li
                      key={step.id}
                      className="flex min-w-0 flex-1 flex-col items-center gap-2 text-center"
                    >
                      <StepNode state={state} />
                      <span
                        className={`text-xs font-medium leading-tight ${
                          state === "active"
                            ? "text-blue-700"
                            : state === "done"
                              ? "text-gray-700"
                              : "text-gray-400"
                        }`}
                      >
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="relative mx-auto flex h-14 w-14 items-center justify-center">
              <span
                className="absolute h-14 w-14 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-500 motion-reduce:animate-none"
                aria-hidden
              />
              <span className="sr-only">Carregando</span>
            </div>

            {showAppointment ? (
              <div className="rounded-xl border border-gray-100 bg-slate-50/80 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-gray-200">
                    {specialistPhotoUrl ? (
                      <Image
                        src={specialistPhotoUrl}
                        alt=""
                        width={44}
                        height={44}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-semibold text-blue-600">
                        {specialistName!.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 text-left">
                    <p className="truncate text-sm font-semibold text-gray-darkest">
                      {specialistName}
                      {specialistRole ? (
                        <span className="font-normal text-gray-500">
                          {" "}
                          · {specialistRole}
                        </span>
                      ) : null}
                    </p>
                    {scheduleParts ? (
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                          <FontAwesomeIcon
                            icon={faCalendar}
                            className="shrink-0 text-gray-400"
                            aria-hidden
                          />
                          {scheduleParts.dateLine}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <FontAwesomeIcon
                            icon={faClock}
                            className="shrink-0 text-gray-400"
                            aria-hidden
                          />
                          {scheduleParts.timeLine}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-1 flex items-start gap-2 text-xs text-gray-600">
                        <FontAwesomeIcon
                          icon={faCalendar}
                          className="mt-0.5 shrink-0 text-gray-400"
                          aria-hidden
                        />
                        <span>{scheduleLine}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}

            <p className="text-center text-xs text-gray-500">
              Não feche esta página. Seu horário permanece reservado por até 15
              minutos.
            </p>
          </div>
        </div>
      </div>
    </ClientPageShell>
  );
}