import { AuthUser } from "@/auth/authTypes";
import { specialistTypeLabel } from "@/utils/specialistTypeLabel";
import type {
  BackendSpecialistDetails,
  BackendUpdateUserProfileRequest,
  SpecialistType,
} from "@/types/backend";
import type { LocalUser } from "@/app/client-user/profile/profile-types";
import {
  DEFAULT_PHONE_COUNTRY_CODE,
  splitPhoneStorage,
} from "@/utils/phone-country-local";
import { formatCepBr } from "@/utils/cep-br";
import { formatCpfBr } from "@/utils/cpf-br";
import type { ProfileFormData } from "../settings/hooks/useProfileForm";
import type { ProfileDetailsData } from "../settings/hooks/useProfileDetailsForm";

export type BackendSpecialistProfile = {
  name?: string;
  email?: string;
  telephone?: string;
  phone?: string;
  cpf?: string;
  birthday?: string;
  dateOfBirth?: string;
  birthDate?: string;
  specialistType?: string;
  education?: string[];
  clinicalSpecialties?: string[];
  therapeuticApproaches?: string[];
  sessionPrice?: number | { value?: number };
  about?: string;
  personalDescription?: string;
  presentationVideoUrl?: string;
  base64Image?: string;
  addressResponse?: {
    street?: string;
    city?: string;
    state?: string;
    zipcode?: string;
    zipCode?: string;
    neighbourhood?: string;
  };
  presentation?: {
    about?: string;
    personalDescription?: string;
    presentationVideoUrl?: string;
    base64Image?: string;
    academicHistory?: string[];
    specializations?: string[];
    therapeuticApproaches?: string[];
  };
};

function readString(source: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function readBirthday(profile: BackendSpecialistProfile): string {
  const raw =
    profile.birthday ?? profile.dateOfBirth ?? profile.birthDate ?? "";
  return raw ? raw.slice(0, 10) : "";
}

const ROLE_LABEL_BY_TYPE: Record<SpecialistType, string> = {
  PSICOLOGO: "Psicólogo Clínico",
  PSIQUIATRA: "Psiquiatra",
  TERAPEUTA: "Terapeuta",
  EDUCADOR_FISICO: "Educador físico",
  NUTRICIONISTA: "Nutricionista",
  ASSESSOR_FINANCEIRO: "Assessor Financeiro",
};

const ROLE_TYPE_BY_LABEL: Record<string, SpecialistType> = {
  "Psicólogo Clínico": "PSICOLOGO",
  Psicólogo: "PSICOLOGO",
  Psiquiatra: "PSIQUIATRA",
  Terapeuta: "TERAPEUTA",
  "Educador físico": "EDUCADOR_FISICO",
  Nutricionista: "NUTRICIONISTA",
  "Assessor Financeiro": "ASSESSOR_FINANCEIRO",
};

function readSessionPrice(profile: BackendSpecialistProfile): number | undefined {
  const raw = profile.sessionPrice;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (raw && typeof raw === "object" && typeof raw.value === "number") {
    return raw.value;
  }
  return undefined;
}

function formatSessionPriceBrl(value: number | undefined): string {
  if (value == null || !Number.isFinite(value)) return "R$ —";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function parsePriceInputToNumber(price: string): number | undefined {
  const trimmed = price.trim();
  if (!trimmed || trimmed === "R$ —") return undefined;
  const normalized = trimmed
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const value = Number.parseFloat(normalized);
  return Number.isFinite(value) ? value : undefined;
}

function specialistRoleLabel(type?: string | null): string {
  if (!type) return "";
  const fromMap = ROLE_LABEL_BY_TYPE[type as SpecialistType];
  if (fromMap) return fromMap;
  return specialistTypeLabel(type);
}

function splitApproaches(approach: string): string[] {
  return approach
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitEducationLines(education: string): string[] {
  return education
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function resolveSpecialistAvatarUrl(
  sessionUser: AuthUser,
  profile: BackendSpecialistProfile,
  details: BackendSpecialistDetails | Record<string, unknown>,
): string {
  if (sessionUser.avatarUrl?.trim()) return sessionUser.avatarUrl.trim();

  const presentation =
    profile.presentation ??
    (typeof details === "object" && details && "presentation" in details
      ? (details as BackendSpecialistDetails).presentation
      : undefined);

  const base64 = presentation?.base64Image?.trim();
  if (!base64) return "";
  if (base64.startsWith("data:")) return base64;
  return `data:image/jpeg;base64,${base64}`;
}

type ProfileCompareOptions = {
  ignoreBirthDate?: boolean;
};

function normalizeProfileFormCompare(
  data: ProfileFormData,
  options?: ProfileCompareOptions,
) {
  const normalized = {
    name: data.name.trim(),
    email: data.email.trim(),
    birthDate: data.birthDate.trim().slice(0, 10),
    phone: data.phone.replace(/\D/g, ""),
    phoneCountryCode: data.phoneCountryCode.replace(/\D/g, ""),
    cep: data.cep.replace(/\D/g, ""),
    neighborhood: data.neighborhood.trim(),
    street: data.street.trim(),
    city: data.city.trim(),
    uf: data.uf.trim().toUpperCase(),
  };

  if (options?.ignoreBirthDate) {
    const { birthDate: _ignored, ...withoutBirthDate } = normalized;
    return withoutBirthDate;
  }

  return normalized;
}

/** Confere se o perfil retornado pelo servidor reflete o que foi enviado. */
export function profileFormMatchesAttempt(
  fromServer: ProfileFormData,
  attempted: ProfileFormData,
  options?: ProfileCompareOptions,
): boolean {
  return (
    JSON.stringify(normalizeProfileFormCompare(fromServer, options)) ===
    JSON.stringify(normalizeProfileFormCompare(attempted, options))
  );
}

export function profileFormDataFromLocalUser(
  user: LocalUser,
  current: ProfileFormData,
): ProfileFormData {
  const phoneParts = splitPhoneStorage(
    user.phone,
    user.phoneCountryCode ?? current.phoneCountryCode ?? DEFAULT_PHONE_COUNTRY_CODE,
  );

  return {
    avatarUrl: user.avatarUrl ?? current.avatarUrl,
    name: user.name ?? "",
    cpf: formatCpfBr(user.cpf ?? current.cpf),
    birthDate: user.birthDate ?? "",
    email: user.email ?? "",
    phoneCountryCode: phoneParts.countryCode,
    phone: phoneParts.nationalPhone,
    cep: user.cep ? formatCepBr(user.cep) : "",
    neighborhood: user.neighborhood ?? "",
    street: user.street ?? "",
    city: user.city ?? "",
    uf: user.uf ?? "",
  };
}

export function mapSpecialistSettings(
  profile: BackendSpecialistProfile,
  detailsRaw: Record<string, unknown>,
  sessionUser: AuthUser,
): { profile: ProfileFormData; details: ProfileDetailsData } {
  const details = detailsRaw as BackendSpecialistDetails;
  const address = profile.addressResponse;
  const presentation =
    profile.presentation ?? details.presentation ?? {};
  const priceValue =
    readSessionPrice(profile) ??
    (typeof details.price === "number" ? details.price : undefined);
  const price = formatSessionPriceBrl(priceValue);

  const profileRecord = profile as unknown as Record<string, unknown>;
  const phoneRaw = readString(profileRecord, "telephone", "phone", "phoneNumber");
  const phoneParts = splitPhoneStorage(phoneRaw);

  const specialties =
    profile.clinicalSpecialties ??
    presentation.specializations ??
    [];

  const educationItems =
    profile.education ??
    presentation.academicHistory ??
    [];

  const approaches =
    profile.therapeuticApproaches ??
    presentation.therapeuticApproaches ??
    [];

  return {
    profile: {
      avatarUrl: resolveSpecialistAvatarUrl(sessionUser, profile, details),
      name: profile.name ?? sessionUser.name ?? "",
      cpf: formatCpfBr(profile.cpf),
      birthDate: readBirthday(profile),
      email: profile.email ?? sessionUser.email ?? "",
      phoneCountryCode: phoneParts.countryCode,
      phone: phoneParts.nationalPhone,
      cep: formatCepBr(address?.zipcode ?? address?.zipCode ?? ""),
      neighborhood: address?.neighbourhood ?? "",
      street: address?.street ?? "",
      city: address?.city ?? "",
      uf: address?.state ?? "",
    },
    details: {
      role: specialistRoleLabel(
        profile.specialistType ?? details.specialistType,
      ),
      code: String(details.registrationNumber ?? ""),
      price,
      summary: String(
        profile.about ?? presentation.about ?? "",
      ),
      videoUrl: String(
        profile.presentationVideoUrl ??
          presentation.presentationVideoUrl ??
          "",
      ),
      approach: approaches.join(", "),
      specialties,
      education: educationItems.join("\n"),
      detailedDescription: String(
        profile.personalDescription ?? presentation.personalDescription ?? "",
      ),
    },
  };
}

function normalizeProfileDetailsCompare(data: ProfileDetailsData) {
  return {
    role: data.role.trim(),
    price: parsePriceInputToNumber(data.price) ?? null,
    summary: data.summary.trim(),
    videoUrl: data.videoUrl.trim(),
    approach: data.approach.trim(),
    specialties: [...data.specialties].map((s) => s.trim()).filter(Boolean).sort(),
    education: splitEducationLines(data.education).join("\n"),
    detailedDescription: data.detailedDescription.trim(),
  };
}

export function profileDetailsMatchesAttempt(
  fromServer: ProfileDetailsData,
  attempted: ProfileDetailsData,
): boolean {
  return (
    JSON.stringify(normalizeProfileDetailsCompare(fromServer)) ===
    JSON.stringify(normalizeProfileDetailsCompare(attempted))
  );
}

export function profileDetailsToUpdatePayload(
  details: ProfileDetailsData,
): BackendUpdateUserProfileRequest {
  const payload: BackendUpdateUserProfileRequest = {};

  const specialistType = ROLE_TYPE_BY_LABEL[details.role.trim()];
  if (specialistType) {
    payload.specialistType = specialistType;
  }

  const sessionPrice = parsePriceInputToNumber(details.price);
  if (sessionPrice != null) {
    payload.sessionPrice = sessionPrice;
  }

  const about = details.summary.trim();
  if (about) payload.about = about;

  const personalDescription = details.detailedDescription.trim();
  if (personalDescription) payload.personalDescription = personalDescription;

  const presentationVideoUrl = details.videoUrl.trim();
  if (presentationVideoUrl) {
    payload.presentationVideoUrl = presentationVideoUrl;
  }

  const education = splitEducationLines(details.education);
  if (education.length > 0) payload.education = education;

  const clinicalSpecialties = details.specialties
    .map((item) => item.trim())
    .filter(Boolean);
  if (clinicalSpecialties.length > 0) {
    payload.clinicalSpecialties = clinicalSpecialties;
  }

  const therapeuticApproaches = splitApproaches(details.approach);
  if (therapeuticApproaches.length > 0) {
    payload.therapeuticApproaches = therapeuticApproaches;
  }

  return payload;
}
