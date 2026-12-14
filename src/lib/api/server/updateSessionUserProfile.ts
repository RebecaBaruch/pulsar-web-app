import { AuthResponse, AuthUser } from "@/auth/authTypes";
import { setSession } from "@/auth/services/sessionService";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import {
  coerceProfileUpdateBody,
  isBackendClientProfilePatch,
  localUserToUpdatePayload,
  mergeCpfFromUserIdentity,
  parseBackendClientProfile,
  profileToLocalUser,
} from "@/app/client-user/services/profileMapper";
import type { BackendClientProfile } from "@/types/backend";
import type { LocalUser } from "@/app/client-user/profile/profile-types";
import {
  profileFormCanSave,
  validateProfileForm,
} from "@/app/client-user/profile/profile-form-validation";

async function fetchBackendProfile(
  userId: string,
): Promise<BackendClientProfile | null> {
  const res = await backendFetch("/api/users/me");
  if (!res.ok) return null;
  const json: unknown = await res.json();
  let profile = parseBackendClientProfile(json);

  if (!profile?.cpf?.trim() && userId) {
    const userRes = await backendFetch(`/api/users/${userId}`);
    if (userRes.ok) {
      profile = mergeCpfFromUserIdentity(profile, await userRes.json());
    }
  }

  return profile;
}

function toAuthUser(sessionUser: AuthUser, profile: LocalUser): AuthUser {
  return {
    id: sessionUser.id,
    role: sessionUser.role,
    name: profile.name ?? sessionUser.name,
    email: profile.email ?? sessionUser.email,
    avatarUrl: sessionUser.avatarUrl,
  };
}

export type UpdateSessionUserProfileResult =
  | { ok: true; user: LocalUser }
  | { ok: false; status: number; error: string };

/** Atualiza perfil via `PATCH /api/users/me` (Java) e refresca a sessão. */
export async function updateSessionUserProfile(
  session: AuthResponse,
  body: unknown,
): Promise<UpdateSessionUserProfileResult> {
  if (session.user.role !== "CLIENT" && session.user.role !== "SPECIALIST") {
    return { ok: false, status: 403, error: "Acesso negado" };
  }

  const form = coerceProfileUpdateBody(body);
  const fieldErrors = validateProfileForm(form);
  if (!profileFormCanSave(form)) {
    const firstError =
      Object.values(fieldErrors).find(Boolean) ??
      "Corrija os campos destacados antes de salvar.";
    return { ok: false, status: 400, error: firstError };
  }

  const payload = isBackendClientProfilePatch(body)
    ? body
    : localUserToUpdatePayload(form);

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

  const profile = await fetchBackendProfile(session.user.id);
  const user = profileToLocalUser(session.user, profile);

  await setSession({
    ...session,
    user: toAuthUser(session.user, user),
  });

  return { ok: true, user };
}