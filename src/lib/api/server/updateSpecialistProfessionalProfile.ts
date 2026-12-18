import { AuthResponse } from "@/auth/authTypes";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import type { ProfileDetailsData } from "@/app/specialist-user/settings/hooks/useProfileDetailsForm";
import {
  profileDetailsToUpdatePayload,
} from "@/app/specialist-user/services/settingsProfileMapper";
import { validateSpecialistProfileDetailsLimits } from "@/app/specialist-user/services/specialistProfileLimits";

export type UpdateSpecialistProfessionalProfileResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

export async function updateSpecialistProfessionalProfile(
  _session: AuthResponse,
  details: ProfileDetailsData,
): Promise<UpdateSpecialistProfessionalProfileResult> {
  const limitError = validateSpecialistProfileDetailsLimits(details);
  if (limitError) {
    return { ok: false, status: 400, error: limitError };
  }

  const payload = profileDetailsToUpdatePayload(details);
  if (Object.keys(payload).length === 0) {
    return {
      ok: false,
      status: 400,
      error: "Nenhum dado válido para atualizar.",
    };
  }

  const res = await backendFetch("/api/users/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: await readBackendError(res),
    };
  }

  return { ok: true };
}

export function isProfessionalProfileFormBody(body: unknown): body is ProfileDetailsData {
  if (!body || typeof body !== "object") return false;
  const record = body as Record<string, unknown>;
  return (
    Array.isArray(record.specialties) &&
    typeof record.summary === "string" &&
    !("phoneCountryCode" in record)
  );
}