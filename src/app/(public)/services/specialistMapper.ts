import type {
  BackendSpecialistDetails,
  SpecialistType as BackendSpecialistTypeEnum,
} from "@/types/backend";
import { specialistTypeLabel } from "@/utils/specialistTypeLabel";
import type { SpecialistType } from "../find-specialist/components/SpecialistCard/type";

type BackendListItem = {
  id: string;
  name: string;
  city?: string;
  state?: string;
  price?: number;
  sessionsCompleted?: number;
  registrationNumber?: string;
  specialistType?: BackendSpecialistTypeEnum;
  presentationVideoUrl?: string;
  presentation?: BackendSpecialistDetails["presentation"];
  averageRating?: number;
};

const PLACEHOLDER_AVATAR =
  "https://ui-avatars.com/api/?background=e5e7eb&color=1f2937&name=";

function parseAverageRating(value: unknown): number {
  if (value == null) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function formatPrice(value?: number): string {
  if (value == null || Number.isNaN(value)) return "R$ —";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

function imageFromPresentation(
  presentation?: BackendSpecialistDetails["presentation"],
  name?: string,
): string {
  const b64 = presentation?.base64Image;
  if (b64?.startsWith("data:")) return b64;
  if (b64 && b64.length > 20) return `data:image/jpeg;base64,${b64}`;
  return `${PLACEHOLDER_AVATAR}${encodeURIComponent(name ?? "E")}`;
}

function readOptionalUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

function presentationVideoUrlFrom(input: {
  presentationVideoUrl?: string;
  presentation?: BackendSpecialistDetails["presentation"];
}): string | undefined {
  return (
    readOptionalUrl(input.presentationVideoUrl) ??
    readOptionalUrl(input.presentation?.presentationVideoUrl)
  );
}

export function normalizeSpecialistDetailsRaw(
  raw: unknown,
):
  | (BackendSpecialistDetails & {
      presentationVideoUrl?: string;
      averageRating?: number;
    })
  | null {
  if (raw == null || typeof raw !== "object") return null;

  let record = raw as Record<string, unknown>;
  const wrapped = record.data;
  if (wrapped && typeof wrapped === "object" && !Array.isArray(wrapped)) {
    record = wrapped as Record<string, unknown>;
  }

  const id = String(record.id ?? "").trim();
  const name = String(record.name ?? "").trim();
  if (!id || !name) return null;

  const presentationRaw = record.presentation;
  const presentation =
    presentationRaw && typeof presentationRaw === "object"
      ? ({
          ...(presentationRaw as BackendSpecialistDetails["presentation"]),
        } as BackendSpecialistDetails["presentation"])
      : undefined;

  const presentationVideoUrl = presentationVideoUrlFrom({
    presentationVideoUrl: readOptionalUrl(record.presentationVideoUrl),
    presentation,
  });

  const mergedPresentation = presentation
    ? {
        ...presentation,
        presentationVideoUrl:
          presentation.presentationVideoUrl ?? presentationVideoUrl,
      }
    : presentationVideoUrl
      ? { presentationVideoUrl }
      : undefined;

  return {
    ...(record as unknown as BackendSpecialistDetails),
    id,
    name,
    presentation: mergedPresentation,
    presentationVideoUrl,
    averageRating:
      typeof record.averageRating === "number"
        ? record.averageRating
        : undefined,
  };
}

function approachesFromPresentation(
  presentation?: BackendSpecialistDetails["presentation"],
) {
  const items =
    presentation?.therapeuticApproaches ??
    presentation?.specializations ??
    [];
  return items.slice(0, 6).map((label) => ({ label }));
}

export function mapBackendListItem(item: BackendListItem): SpecialistType {
  const presentation = item.presentation;
  return {
    id: item.id,
    name: item.name,
    role: specialistTypeLabel(item.specialistType),
    crm: item.registrationNumber ?? "",
    location: [item.city, item.state].filter(Boolean).join(", "),
    rating: parseAverageRating(item.averageRating),
    specialties: (presentation?.specializations ?? []).map((label) => ({
      label,
    })),
    reviews: item.sessionsCompleted ?? 0,
    approach: approachesFromPresentation(presentation),
    price: formatPrice(item.price),
    imgSrc: imageFromPresentation(presentation, item.name),
    about: presentation?.about,
    education: presentation?.academicHistory ?? [],
    personalDescription: presentation?.personalDescription ?? "",
    videoUrl: presentationVideoUrlFrom({ presentationVideoUrl: item.presentationVideoUrl, presentation }),
  };
}

export function mapBackendDetails(
  details: BackendSpecialistDetails & {
    presentationVideoUrl?: string;
    averageRating?: number;
  },
): SpecialistType {
  const presentation = details.presentation;
  return {
    id: details.id,
    name: details.name,
    role: specialistTypeLabel(details.specialistType),
    crm: details.registrationNumber ?? "",
    location: [details.city, details.state].filter(Boolean).join(", "),
    rating: parseAverageRating(details.averageRating),
    specialties: (presentation?.specializations ?? []).map((label) => ({
      label,
    })),
    reviews: details.sessionsCompleted ?? 0,
    approach: approachesFromPresentation(presentation),
    price: formatPrice(details.price),
    imgSrc: imageFromPresentation(presentation, details.name),
    about: presentation?.about,
    education: presentation?.academicHistory ?? [],
    personalDescription: presentation?.personalDescription ?? "",
    videoUrl: presentationVideoUrlFrom(details),
  };
}
