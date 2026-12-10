/** Normaliza status da sessão vindo do Java (`SessionStatus`). */
export function normalizeSessionStatus(
  status?: string | null,
): string | undefined {
  if (!status) return undefined;
  return status.trim().toUpperCase();
}

export type HistoryReviewState =
  | "hidden"
  | "actionable"
  | "submitted"
  | "unavailable";

export type HistoryReviewPresentation = {
  reviewState: HistoryReviewState;
  unavailableMessage?: string;
};

/**
 * Histórico do backend = sessões com horário no passado, não necessariamente COMPLETED.
 * A avaliação só é aceita pela API com sessão COMPLETED.
 */
export function historyReviewPresentation(
  status?: string | null,
  reviewSubmitted?: boolean,
): HistoryReviewPresentation {
  if (reviewSubmitted) {
    return { reviewState: "submitted" };
  }

  const normalized = normalizeSessionStatus(status);

  if (
    normalized === "CANCELLED" ||
    normalized === "NO_SHOW" ||
    normalized === "AWAITING_PAYMENT" ||
    normalized === "SCHEDULING"
  ) {
    return { reviewState: "hidden" };
  }

  if (normalized === "COMPLETED") {
    return { reviewState: "actionable" };
  }

  if (
    normalized === "PENDING_COMPLETION" ||
    normalized === "CONFIRMED" ||
    !normalized
  ) {
    return {
      reviewState: "unavailable",
      unavailableMessage: historyReviewBlockedMessage(status),
    };
  }

  return { reviewState: "hidden" };
}

/** @deprecated Prefer {@link historyReviewPresentation} */
export function historyReviewFlags(status?: string | null): {
  showReviewButton: boolean;
  canSubmitReview: boolean;
} {
  const { reviewState } = historyReviewPresentation(status);
  return {
    showReviewButton:
      reviewState === "actionable" || reviewState === "unavailable",
    canSubmitReview: reviewState === "actionable",
  };
}

export function historyReviewBlockedMessage(status?: string | null): string {
  const normalized = normalizeSessionStatus(status);
  if (normalized === "PENDING_COMPLETION" || !normalized) {
    return "O especialista ainda precisa confirmar a conclusão desta sessão antes da avaliação.";
  }
  if (normalized === "CONFIRMED") {
    return "Esta sessão ainda não foi marcada como concluída. Aguarde a confirmação do especialista.";
  }
  return "Esta sessão ainda não está disponível para avaliação.";
}