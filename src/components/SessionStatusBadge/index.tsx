"use client";

import React from "react";
import { normalizeSessionStatus } from "@/app/client-user/services/sessionReview";

type SessionStatusBadgeProps = {
  status?: string;
  /** Próximas: confirmação no topo. Histórico: conclusão/cancelamento etc. */
  context?: "upcoming" | "history";
};

function StatusDot({ className }: { className: string }) {
  return (
    <span
      className={`h-1.5 w-1.5 shrink-0 rounded-full ${className}`}
      aria-hidden
    />
  );
}

const badgeClass =
  "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold";

export default function SessionStatusBadge({
  status,
  context = "upcoming",
}: SessionStatusBadgeProps) {
  const normalized = normalizeSessionStatus(status);

  if (normalized === "AWAITING_PAYMENT") {
    return (
      <span className={`${badgeClass} bg-amber-50 text-amber-900`}>
        <StatusDot className="bg-amber-600" />
        Pagamento pendente
      </span>
    );
  }

  if (normalized === "SCHEDULING") {
    return (
      <span className={`${badgeClass} bg-blue-100 text-blue`}>
        <StatusDot className="bg-blue" />
        Agendando
      </span>
    );
  }

  if (context === "history") {
    if (normalized === "COMPLETED") {
      return (
        <span className={`${badgeClass} bg-green-50 text-green-800`}>
          <StatusDot className="bg-green" />
          Sessão realizada
        </span>
      );
    }

    if (normalized === "CANCELLED") {
      return (
        <span className={`${badgeClass} bg-gray-light text-gray-dark`}>
          <StatusDot className="bg-gray-dark" />
          Sessão cancelada
        </span>
      );
    }

    if (normalized === "NO_SHOW") {
      return (
        <span className={`${badgeClass} bg-red-50 text-red-800`}>
          <StatusDot className="bg-red-600" />
          Não compareceu
        </span>
      );
    }

    if (normalized === "PENDING_COMPLETION") {
      return null;
    }

    if (normalized === "CONFIRMED") {
      return (
        <span className={`${badgeClass} bg-blue-100 text-blue`}>
          <StatusDot className="bg-blue" />
          Aguardando conclusão
        </span>
      );
    }

    if (!normalized) {
      return (
        <span className={`${badgeClass} bg-gray-light text-gray-dark`}>
          <StatusDot className="bg-gray-dark" />
          Sem status
        </span>
      );
    }
  }

  if (normalized === "CONFIRMED" || !status) {
    return (
      <span className={`${badgeClass} bg-green-50 text-green-800`}>
        <StatusDot className="bg-green" />
        Sessão confirmada
      </span>
    );
  }

  return (
    <span className={`${badgeClass} bg-green-50 text-green-800`}>
      <StatusDot className="bg-green" />
      Sessão confirmada
    </span>
  );
}

export function isSessionAwaitingPayment(status?: string): boolean {
  return normalizeSessionStatus(status) === "AWAITING_PAYMENT";
}