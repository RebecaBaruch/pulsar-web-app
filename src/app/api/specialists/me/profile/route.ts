import { NextResponse } from "next/server";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import { requireSpecialistSession } from "@/lib/api/server/requireSpecialistSession";
import { updateSessionUserProfile } from "@/lib/api/server/updateSessionUserProfile";
import {
  isProfessionalProfileFormBody,
  updateSpecialistProfessionalProfile,
} from "@/lib/api/server/updateSpecialistProfessionalProfile";
import {
  mergeCpfFromUserIdentity,
  readBackendUserMeRecord,
} from "@/app/client-user/services/profileMapper";
import {
  mapSpecialistSettings,
  type BackendSpecialistProfile,
} from "@/app/specialist-user/services/settingsProfileMapper";

export async function GET() {
  const session = await requireSpecialistSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const profileRes = await backendFetch("/api/users/me");
    if (!profileRes.ok) {
      return NextResponse.json(
        { error: await readBackendError(profileRes) },
        { status: profileRes.status },
      );
    }
    const profileJson: unknown = await profileRes.json();
    const profileSource = readBackendUserMeRecord(profileJson);
    let profile = (profileSource ?? profileJson ?? {}) as BackendSpecialistProfile;

    if (!profile.cpf?.trim()) {
      const userRes = await backendFetch(`/api/users/${session.user.id}`);
      if (userRes.ok) {
        const withCpf = mergeCpfFromUserIdentity(null, await userRes.json());
        if (withCpf?.cpf) {
          profile = { ...profile, cpf: withCpf.cpf };
        }
      }
    }

    let detailsExtra: Record<string, unknown> = {};
    const detailsRes = await backendFetch(
      `/api/specialists/${session.user.id}`,
    );
    if (detailsRes.ok) {
      detailsExtra = await detailsRes.json();
    }

    return NextResponse.json(
      mapSpecialistSettings(profile, detailsExtra, session.user),
    );
  } catch (error) {
    console.error("GET specialist profile settings", error);
    return NextResponse.json(
      { error: "Erro ao carregar perfil" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  const session = await requireSpecialistSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body: unknown = await req.json();

    if (isProfessionalProfileFormBody(body)) {
      const result = await updateSpecialistProfessionalProfile(session, body);
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: result.status });
      }
      return NextResponse.json({ ok: true });
    }

    const result = await updateSessionUserProfile(session, body);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ user: result.user });
  } catch (error) {
    console.error("PATCH specialist profile settings", error);
    return NextResponse.json(
      { error: "Erro ao atualizar perfil" },
      { status: 500 },
    );
  }
}
