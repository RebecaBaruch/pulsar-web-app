import type { AuthUser } from "@/auth/authTypes";
import { backendFetch } from "@/lib/api/server/backendClient";
import { readBackendUserMeRecord } from "@/app/client-user/services/profileMapper";
import {
  resolveSpecialistAvatarUrl,
  type BackendSpecialistProfile,
} from "@/app/specialist-user/services/settingsProfileMapper";

/** Mesma origem da foto em Configurações → Perfil (`presentation.base64Image`). */
export async function fetchSpecialistAvatarUrl(
  sessionUser: AuthUser,
): Promise<string | undefined> {
  const profileRes = await backendFetch("/api/users/me");
  if (!profileRes.ok) return undefined;

  const profileJson: unknown = await profileRes.json();
  const profileSource = readBackendUserMeRecord(profileJson);
  const profile = (profileSource ?? profileJson ?? {}) as BackendSpecialistProfile;

  let details: Record<string, unknown> = {};
  const detailsRes = await backendFetch(`/api/specialists/${sessionUser.id}`);
  if (detailsRes.ok) {
    details = await detailsRes.json();
  }

  const avatarUrl = resolveSpecialistAvatarUrl(sessionUser, profile, details);
  return avatarUrl.trim() || undefined;
}