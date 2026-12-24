import { timesFromDailyAvailability } from "@/utils/specialistAvailability";
import type { SpecialistType } from "../find-specialist/components/SpecialistCard/type";
import { mapBackendDetails, normalizeSpecialistDetailsRaw } from "./specialistMapper";
import { specialistsFromApiPayload } from "./specialistsList";

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data?.error ?? data?.message ?? res.statusText;
  } catch {
    return res.statusText;
  }
}

export async function fetchSpecialistsList(params?: {
  page?: number;
  size?: number;
  specialistType?: string;
  minPrice?: number;
  maxPrice?: number;
}): Promise<SpecialistType[]> {
  const search = new URLSearchParams();
  if (params?.page != null) search.set("page", String(params.page));
  if (params?.size != null) search.set("size", String(params.size));
  if (params?.specialistType) search.set("specialistType", params.specialistType);
  if (params?.minPrice != null) search.set("minPrice", String(params.minPrice));
  if (params?.maxPrice != null) search.set("maxPrice", String(params.maxPrice));

  const qs = search.toString();
  const res = await fetch(`/api/specialists${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }

  const data = await res.json();
  return specialistsFromApiPayload(data);
}

export async function fetchSpecialistById(
  specialistId: string,
): Promise<SpecialistType | null> {
  const res = await fetch(`/api/specialists/${specialistId}`, {
    cache: "no-store",
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(await parseError(res));
  }

  const data = await res.json();
  const details = normalizeSpecialistDetailsRaw(data);
  if (!details) return null;
  return mapBackendDetails(details);
}

export async function fetchSpecialistReviews(
  specialistId: string,
): Promise<unknown> {
  const res = await fetch(`/api/specialists/${specialistId}/reviews`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }

  return res.json();
}

export async function fetchAvailabilityDates(
  specialistId: string,
  year: number,
  month: number,
): Promise<string[]> {
  const res = await fetch(
    `/api/specialists/${specialistId}/availability?year=${year}&month=${month + 1}`,
    { cache: "no-store", credentials: "include" },
  );
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : (data?.dates ?? []);
}

export async function fetchAvailabilityTimes(
  specialistId: string,
  dateISO: string,
): Promise<string[]> {
  const res = await fetch(
    `/api/specialists/${specialistId}/availability/${dateISO}`,
    { cache: "no-store", credentials: "include" },
  );
  if (!res.ok) return [];
  const data = await res.json();
  return timesFromDailyAvailability(data);
}
