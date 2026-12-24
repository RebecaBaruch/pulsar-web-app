"use client";

import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { isSessionWithinCancelNoticeWindow } from "@/utils/sessionCancellationPolicy";
import {
  faCircleInfo,
  faTriangleExclamation,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import PrimaryButton from "@/components/Buttons/PrimaryButton";
import SecondaryButton from "@/components/Buttons/SecondaryButton";

export type CancelSessionModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isConfirming?: boolean;
  specialistName: string;
  sessionDate: string;
  sessionTime: string;
  startTimeIso?: string;
  /** Mensagem retornada pelo backend quando o cancelamento é recusado. */
  confirmError?: string | null;
};

export default function CancelSessionModal({
  isOpen,
  onClose,
  onConfirm,
  isConfirming = false,
  specialistName,
  sessionDate,
  sessionTime,
  startTimeIso,
  confirmError = null,
}: CancelSessionModalProps) {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isConfirming) onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, isConfirming, onClose]);

  if (!isOpen) return null;

  const isWithin24Hours = startTimeIso
    ? isSessionWithinCancelNoticeWindow(startTimeIso)
    : false;
  const showShortNotice = Boolean(startTimeIso && isWithin24Hours);
  const showStandardNotice = Boolean(startTimeIso && !isWithin24Hours);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isConfirming) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-session-modal-title"
        aria-describedby="cancel-session-modal-description"
        className="relative flex w-full max-w-md flex-col gap-5 rounded-lg bg-white p-6 shadow-xl"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={isConfirming}
          className="absolute right-3 top-3 cursor-pointer rounded p-1.5 text-gray transition-colors hover:bg-gray-lightest hover:text-gray-darkest disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Fechar"
        >
          <FontAwesomeIcon icon={faXmark} className="text-sm" />
        </button>

        <header className="flex flex-col gap-2 pr-8 text-center">
          <h2
            id="cancel-session-modal-title"
            className="text-lg font-semibold text-gray-darkest"
          >
            Cancelar sessão?
          </h2>
          <p
            id="cancel-session-modal-description"
            className="text-sm leading-relaxed text-gray"
          >
            Você está cancelando o atendimento com{" "}
            <span className="font-semibold text-gray-darkest">
              {specialistName}
            </span>{" "}
            em{" "}
            <span className="font-medium text-gray-darkest">
              {sessionDate}
            </span>{" "}
            às{" "}
            <span className="font-medium text-gray-darkest">{sessionTime}</span>
            .
          </p>
        </header>

        {confirmError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800"
          >
            {confirmError}
          </div>
        ) : null}

        {showShortNotice ? (
          <div className="flex gap-3 rounded-lg border border-amber-200/80 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
            <FontAwesomeIcon
              icon={faTriangleExclamation}
              className="mt-0.5 shrink-0 text-sm text-amber-500"
            />
            <div>
              <span className="mb-0.5 block font-semibold">
                Sessão em menos de 24 horas
              </span>
              O valor pago será reembolsado integralmente. Se puder, avise{" "}
              {specialistName.split(" ")[0] || "o profissional"} pelo chat
              sobre o cancelamento.
            </div>
          </div>
        ) : null}

        {showStandardNotice ? (
          <div className="flex gap-3 rounded-lg bg-blue-100 p-3.5 text-xs leading-relaxed text-gray-darkest">
            <FontAwesomeIcon
              icon={faCircleInfo}
              className="mt-0.5 shrink-0 text-sm text-blue"
            />
            <div>
              <span className="mb-0.5 block font-semibold text-gray-darkest">
                Reembolso
              </span>
              O cancelamento dispara a solicitação de estorno automático do
              valor pago de volta para você.
            </div>
          </div>
        ) : null}

        {!startTimeIso && !confirmError ? (
          <div className="flex gap-3 rounded-lg bg-blue-100 p-3.5 text-xs leading-relaxed text-gray-darkest">
            <FontAwesomeIcon
              icon={faCircleInfo}
              className="mt-0.5 shrink-0 text-sm text-blue"
            />
            <div>
              A confirmação segue as regras do sistema; o reembolso, se
              aplicável, é processado automaticamente após o cancelamento.
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-2.5">
          <PrimaryButton
            color="red"
            text="Sim, cancelar sessão"
            onClick={onConfirm}
            isLoading={isConfirming}
            isDisabled={isConfirming}
          />
          <SecondaryButton
            color="blue"
            text="Manter sessão"
            onClick={onClose}
            isDisabled={isConfirming}
          />
        </div>
      </div>
    </div>
  );
}