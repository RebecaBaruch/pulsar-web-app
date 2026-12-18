/** Limites das colunas `varchar(255)` em `specialist_profiles` (API Java). */
export const SPECIALIST_PROFILE_ABOUT_MAX_LENGTH = 255;
export const SPECIALIST_PROFILE_PERSONAL_DESCRIPTION_MAX_LENGTH = 255;
export const SPECIALIST_PROFILE_PRESENTATION_VIDEO_URL_MAX_LENGTH = 255;

export type SpecialistProfileDetailsLimitField =
  | "summary"
  | "detailedDescription"
  | "videoUrl";

const LIMIT_LABELS: Record<SpecialistProfileDetailsLimitField, string> = {
  summary: "Sobre (resumo)",
  detailedDescription: "Descrição detalhada",
  videoUrl: "Vídeo de apresentação",
};

const LIMITS: Record<SpecialistProfileDetailsLimitField, number> = {
  summary: SPECIALIST_PROFILE_ABOUT_MAX_LENGTH,
  detailedDescription: SPECIALIST_PROFILE_PERSONAL_DESCRIPTION_MAX_LENGTH,
  videoUrl: SPECIALIST_PROFILE_PRESENTATION_VIDEO_URL_MAX_LENGTH,
};

export function specialistProfileDetailsLimitError(
  field: SpecialistProfileDetailsLimitField,
  value: string,
): string | null {
  const trimmed = value.trim();
  const max = LIMITS[field];
  if (trimmed.length <= max) return null;
  return `${LIMIT_LABELS[field]}: use no máximo ${max} caracteres (você tem ${trimmed.length}).`;
}

export function validateSpecialistProfileDetailsLimits(input: {
  summary: string;
  detailedDescription: string;
  videoUrl: string;
}): string | null {
  for (const field of [
    "summary",
    "detailedDescription",
    "videoUrl",
  ] as const) {
    const message = specialistProfileDetailsLimitError(field, input[field]);
    if (message) return message;
  }
  return null;
}