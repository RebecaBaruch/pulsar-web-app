"use client";

import React from "react";
import Image from "next/image";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { RoutesUrls } from "@/utils/enum/routes-url";
import { redirectToBookingPaymentUrl } from "@/utils/bookingAttempt";
import {
  faCalendar,
  faClock,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";

export type PendingBookingPhase = "payment" | "confirming";

export type PendingBookingBannerProps = {
  specialistName: string;
  specialistRole?: string;
  profilePictureUrl?: string;
  scheduleLine: string;
  phase: PendingBookingPhase;
  paymentUrl?: string | null;
  /** ISO — prazo da reserva (~15 min). */
  expiresAt?: string | null;
};

type PendingBookingBannerComponentProps = PendingBookingBannerProps & {
  onOpenPendingFlow: () => void;
  onCancel?: () => void;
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

export function buildPendingBookingScheduleLine(
  appointmentDate?: string,
  appointmentTime?: string,
  timeZone?: string,
): string {
  if (!appointmentDate || !appointmentTime) return "—";

  const date = new Date(appointmentDate);
  if (Number.isNaN(date.getTime())) {
    return `${appointmentDate}, ${appointmentTime}`;
  }

  const weekday = date
    .toLocaleDateString("pt-BR", { weekday: "long" })
    .replace(/^\w/, (c) => c.toUpperCase());
  const dayMonth = date.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
  });
  const tzShort = timeZone?.includes("São Paulo")
    ? "São Paulo"
    : timeZone?.split(",")[0]?.trim() || "São Paulo";

  return `${weekday}, ${dayMonth}, ${appointmentTime} (${tzShort})`;
}

export default function PendingBookingBanner({
  specialistName,
  specialistRole,
  profilePictureUrl,
  scheduleLine,
  phase,
  paymentUrl,
  expiresAt,
  onOpenPendingFlow,
  onCancel,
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
  const isConfirming = phase === "confirming";

  const handlePay = () => {
    if (expired) return;
    if (redirectToBookingPaymentUrl(paymentUrl)) return;
    onOpenPendingFlow();
  };

  const roleSuffix = specialistRole ? ` · ${specialistRole}` : "";

  return (
    <section
      aria-labelledby={headingId}
      aria-live={isConfirming ? "polite" : undefined}
      className="w-full rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-semibold uppercase tracking-wide ${
                isConfirming
                  ? "bg-blue-50 text-blue-800"
                  : "bg-amber-50 text-amber-900"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isConfirming ? "bg-blue-600" : "bg-amber-600"
                }`}
                aria-hidden
              />
              {isConfirming ? "Confirmando pagamento" : "Pagamento pendente"}
            </span>
            {!isConfirming && expiresAt && remainingMs !== null && !expired ? (
              <>
                <span className="text-gray-300" aria-hidden>
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-gray-500">
                  <FontAwesomeIcon icon={faClock} className="text-[0.65rem]" />
                  Expira em {formatCountdown(remainingMs)}
                </span>
              </>
            ) : null}
            {isConfirming ? (
              <>
                <span className="text-gray-300" aria-hidden>
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-gray-600">
                  <FontAwesomeIcon
                    icon={faSpinner}
                    spin
                    className="text-blue text-[0.7rem]"
                  />
                  Aguarde alguns instantes
                </span>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 ring-1 ring-gray-200">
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
            <div className="min-w-0">
              <h2
                id={headingId}
                className="truncate text-sm font-semibold text-gray-darkest md:text-base"
              >
                Sessão com {specialistName}
                {roleSuffix}
              </h2>
            </div>
          </div>

          <div className="flex items-start gap-2 text-sm text-gray-600">
            <FontAwesomeIcon
              icon={faCalendar}
              className="mt-0.5 shrink-0 text-gray-400 text-xs"
              aria-hidden
            />
            <span>{scheduleLine}</span>
          </div>

          {expired ? (
            <p className="text-sm text-red-700">
              A reserva expirou. Escolha outro horário para agendar.
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row lg:min-w-[17rem] lg:flex-col-reverse xl:flex-row xl:items-center">
          {isConfirming ? (
            <button
              type="button"
              onClick={onOpenPendingFlow}
              className="min-h-10 rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              Ver detalhes
            </button>
          ) : expired ? (
            <PrimaryButton
              size="md"
              fullWidth
              text="Agendar novamente"
              color="gray"
              onClick={() => {
                window.location.href = RoutesUrls.FIND_SPECIALIST;
              }}
            />
          ) : (
            <>
              <button
                type="button"
                onClick={() => onCancel?.()}
                className="min-h-10 flex-1 rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 sm:min-w-[7.5rem] sm:flex-none"
              >
                Cancelar
              </button>
              <div className="min-h-10 flex-1 sm:flex-none">
                <PrimaryButton
                  size="md"
                  fullWidth
                  text="Concluir pagamento"
                  onClick={handlePay}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}