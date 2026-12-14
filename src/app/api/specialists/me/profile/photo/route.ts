import { NextResponse } from "next/server";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import { requireSpecialistSession } from "@/lib/api/server/requireSpecialistSession";

type PhotoPutBody = {
  base64Image?: string;
};

function parseBase64Image(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const raw = (body as PhotoPutBody).base64Image;
  if (typeof raw !== "string" || !raw.trim()) return null;
  return raw.trim();
}

export async function PUT(req: Request) {
  const session = await requireSpecialistSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body: unknown = await req.json();
    const base64Image = parseBase64Image(body);
    if (!base64Image) {
      return NextResponse.json(
        { error: "Imagem em base64 é obrigatória." },
        { status: 400 },
      );
    }

    // Foto e apresentação do especialista: `PATCH /api/users/me` (UpdateUserProfileRequest).
    const res = await backendFetch("/api/users/me", {
      method: "PATCH",
      body: JSON.stringify({ base64Image }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: await readBackendError(res) },
        { status: res.status },
      );
    }

    if (res.status === 204) {
      return NextResponse.json({ ok: true });
    }
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    console.error("PUT specialist profile photo", error);
    return NextResponse.json(
      { error: "Erro ao enviar foto de perfil" },
      { status: 500 },
    );
  }
}