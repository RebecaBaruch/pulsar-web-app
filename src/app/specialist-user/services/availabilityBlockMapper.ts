export type BlockFormInput = {
  blockType: string;
  startDate: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  reason?: string;
};

function padTime(value: string, fallback: string): string {
  const raw = value?.trim() || fallback;
  if (/^\d{2}:\d{2}:\d{2}$/.test(raw)) return raw;
  if (/^\d{2}:\d{2}$/.test(raw)) return `${raw}:00`;
  return fallback;
}

function inferBlockLabel(startsAt: string, endsAt: string): string {
  const startDate = startsAt.slice(0, 10);
  const endDate = endsAt.slice(0, 10);
  const startTime = startsAt.slice(11, 16);
  const endTime = endsAt.slice(11, 16);

  if (startDate !== endDate) return "Periodo";
  if (startTime === "00:00" && endTime >= "23:59") return "Dia inteiro";
  return "Horario";
}

/** Converte o formulário da UI para o contrato `POST /api/availabilities/blocks/`. */
export function buildAvailabilityBlockPayload(input: BlockFormInput): {
  startsAt: string;
  endsAt: string;
  reason: string;
} {
  if (!input.startDate?.trim()) {
    throw new Error("Informe a data do bloqueio.");
  }
  if (!input.blockType?.trim()) {
    throw new Error("Selecione o tipo de bloqueio.");
  }

  const startDate = input.startDate.trim();
  const endDate = (input.endDate?.trim() || startDate).trim();
  const reason = input.reason?.trim() || "Bloqueio de agenda";

  if (input.blockType === "Dia inteiro") {
    return {
      startsAt: `${startDate}T00:00:00`,
      endsAt: `${startDate}T23:59:59`,
      reason,
    };
  }

  if (input.blockType === "Periodo") {
    return {
      startsAt: `${startDate}T00:00:00`,
      endsAt: `${endDate}T23:59:59`,
      reason,
    };
  }

  if (input.blockType === "Horario") {
    const startTime = padTime(input.startTime ?? "", "08:00:00");
    const endTime = padTime(input.endTime ?? "", "18:00:00");
    return {
      startsAt: `${startDate}T${startTime}`,
      endsAt: `${startDate}T${endTime}`,
      reason,
    };
  }

  throw new Error("Tipo de bloqueio inválido.");
}

export function mapBackendAvailabilityBlock(raw: Record<string, unknown>) {
  const startsAt = String(raw.startsAt ?? "");
  const endsAt = String(raw.endsAt ?? startsAt);
  const startDate = startsAt.slice(0, 10);
  const endDate = String(raw.endsAt ?? startsAt).slice(0, 10);

  return {
    id: String(raw.id ?? ""),
    type: inferBlockLabel(startsAt, String(raw.endsAt ?? startsAt)),
    startDate,
    endDate,
    startTime: startsAt.length >= 16 ? startsAt.slice(11, 16) : undefined,
    endTime:
      String(raw.endsAt ?? "").length >= 16
        ? String(raw.endsAt).slice(11, 16)
        : undefined,
    reason: String(raw.reason ?? "Bloqueio"),
  };
}