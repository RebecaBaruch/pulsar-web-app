import { NextResponse } from "next/server";
import {
  getSessionAccessToken,
  getSessionCookie,
} from "@/auth/services/sessionService";
import { backendFetch } from "@/lib/api/server/backendClient";
import {
  mergeCpfFromUserIdentity,
  parseBackendClientProfile,
  profileToLocalUser,
} from "@/app/client-user/services/profileMapper";
import type { BackendClientProfile } from "@/types/backend";
import { updateSessionUserProfile } from "@/lib/api/server/updateSessionUserProfile";
import { fetchSpecialistAvatarUrl } from "@/lib/api/server/specialistAvatar";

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

export async function GET() {
  const session = await getSessionCookie();

  if (!session?.user || !getSessionAccessToken(session)) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    const profile = await fetchBackendProfile(session.user.id);
    let user = profileToLocalUser(session.user, profile);
    if (session.user.role === "SPECIALIST") {
      const avatarUrl = await fetchSpecialistAvatarUrl(session.user);
      if (avatarUrl) {
        user = { ...user, avatarUrl };
      }
    }
    return NextResponse.json({ user });
  } catch (error) {
    console.error("GET /api/me", error);
    return NextResponse.json({ user: session.user });
  }
}

export async function PATCH(req: Request) {
  const session = await getSessionCookie();

  if (!session?.user || !getSessionAccessToken(session)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (session.user.role !== "CLIENT" && session.user.role !== "SPECIALIST") {
    return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  }

  try {
    const body: unknown = await req.json();
    const result = await updateSessionUserProfile(session, body);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ user: result.user });
  } catch (error) {
    console.error("PATCH /api/me", error);
    return NextResponse.json(
      { error: "Erro ao atualizar perfil" },
      { status: 500 },
    );
  }
}
