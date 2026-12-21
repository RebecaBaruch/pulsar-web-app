import { ClientUserApiError } from "./clientUserApi";

export const SESSION_CANCEL_SUCCESS_MESSAGE = "Sessão cancelada com sucesso.";

const HTTP_STATUS_FALLBACK_PT: Record<number, string> = {
  400: "Não foi possível processar o pedido. Verifique os dados e tente novamente.",
  401: "Sua sessão expirou. Faça login novamente.",
  403: "Você não tem permissão para realizar esta ação.",
  404: "Registro não encontrado.",
  409: "Esta ação não está disponível no estado atual.",
  422: "Não foi possível concluir a operação com os dados atuais.",
  500: "Erro no servidor. Tente novamente em instantes.",
  502: "Serviço indisponível no momento. Tente novamente em instantes.",
  503: "Serviço temporariamente indisponível. Tente novamente em instantes.",
};

const EN_STATUS_TEXT_PT: Record<string, string> = {
  unauthorized: "Não autorizado.",
  forbidden: "Acesso negado.",
  "not found": "Registro não encontrado.",
  "bad request": "Requisição inválida.",
  "internal server error": "Erro interno do servidor. Tente novamente.",
  "service unavailable": "Serviço indisponível. Tente novamente em instantes.",
  "gateway timeout": "O servidor demorou para responder. Tente novamente.",
};

const EN_PHRASE_TO_PT: Array<[RegExp, string]> = [
  [
    /session.*(cannot|can't).*(cancel)/i,
    "Esta sessão não pode ser cancelada.",
  ],
  [/cannot cancel/i, "Não é possível cancelar esta sessão."],
  [/already cancelled|canceled/i, "Esta sessão já foi cancelada."],
  [
    /cancel(?:lation)?.*not allowed|not.*allowed.*cancel/i,
    "O cancelamento não é permitido para esta sessão.",
  ],
  [
    /too late.*cancel|cancel.*deadline|past.*cancel/i,
    "O prazo para cancelar esta sessão já expirou.",
  ],
  [
    /less than .*24.*hour|within .*24.*hour/i,
    "Não é possível cancelar com menos de 24 horas de antecedência.",
  ],
  [/invalid session/i, "Sessão inválida."],
  [/payment.*required|awaiting payment/i,
    "Esta sessão ainda não está apta para cancelamento.",
  ],
];

function isLikelyPortuguese(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (/[ãõáéíóúâêôçÃÕÁÉÍÓÚÂÊÔÇ]/.test(trimmed)) return true;
  return /\b(não|sessão|erro|cancelar|possível|usuário|serviço|tente|novamente)\b/i.test(
    trimmed,
  );
}

function looksLikeEnglishTechnical(text: string): boolean {
  return /\b(the|error|failed|invalid|session|unauthorized|forbidden|cannot|can't)\b/i.test(
    text,
  );
}

export function translateApiMessageToPtBr(message: string): string {
  const trimmed = message.trim();
  if (!trimmed) return trimmed;
  if (isLikelyPortuguese(trimmed)) return trimmed;

  const normalized = trimmed.toLowerCase();
  if (EN_STATUS_TEXT_PT[normalized]) {
    return EN_STATUS_TEXT_PT[normalized];
  }

  for (const [pattern, pt] of EN_PHRASE_TO_PT) {
    if (pattern.test(trimmed)) return pt;
  }

  if (looksLikeEnglishTechnical(trimmed)) {
    return "Não foi possível concluir a operação. Tente novamente ou entre em contato com o suporte.";
  }

  return trimmed;
}

type ClientUserApiErrorOptions = {
  fallback: string;
  statusOverrides?: Partial<Record<number, string>>;
};

export function clientUserApiErrorMessage(
  error: unknown,
  { fallback, statusOverrides = {} }: ClientUserApiErrorOptions,
): string {
  if (!(error instanceof ClientUserApiError)) {
    return fallback;
  }

  const override = statusOverrides[error.status];
  if (override) return override;

  const translated = translateApiMessageToPtBr(error.message);
  if (translated && translated !== error.message) {
    return translated;
  }

  if (isLikelyPortuguese(error.message)) {
    return error.message;
  }

  const statusFallback = HTTP_STATUS_FALLBACK_PT[error.status];
  if (statusFallback) return statusFallback;

  return fallback;
}

export function sessionCancelErrorMessage(error: unknown): string {
  return clientUserApiErrorMessage(error, {
    fallback: "Não foi possível cancelar a sessão. Tente novamente.",
    statusOverrides: {
      401: "Faça login novamente para cancelar a sessão.",
      403: "Você não tem permissão para cancelar esta sessão.",
      404: "Sessão não encontrada.",
      409: "Esta sessão não pode mais ser cancelada.",
      422: "Não é possível cancelar esta sessão no estado atual.",
    },
  });
}