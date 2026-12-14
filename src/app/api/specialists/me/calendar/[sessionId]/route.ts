import { NextResponse } from "next/server";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import { requireSpecialistSession } from "@/lib/api/server/requireSpecialistSession";

type RouteContext = {
  params: Promise<{ sessionId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const session = await requireSpecialistSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { sessionId } = await context.params;

  try {
    const res = await backendFetch(
      `/api/specialists/me/calendar/${sessionId}`,
    );
    if (!res.ok) {
      return NextResponse.json(
        { error: await readBackendError(res) },
        { status: res.status },
      );
    }
    return NextResponse.json(await res.json());
  } catch (error) {
    console.error("GET /api/specialists/me/calendar/[sessionId]", error);
    return NextResponse.json(
      { error: "Erro ao carregar detalhes da sessão" },
      { status: 500 },
    );
  }
}