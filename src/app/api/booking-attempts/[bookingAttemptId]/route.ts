import { NextResponse } from "next/server";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import { requireClientSession } from "@/lib/api/server/requireClientSession";

type RouteContext = {
  params: Promise<{ bookingAttemptId: string }>;
};

export async function GET(_req: Request, context: RouteContext) {
  const session = await requireClientSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { bookingAttemptId } = await context.params;
  if (!bookingAttemptId) {
    return NextResponse.json({ error: "Tentativa inválida" }, { status: 400 });
  }

  try {
    const res = await backendFetch(`/api/booking-attempts/${bookingAttemptId}`, {
      signal: AbortSignal.timeout(25_000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: await readBackendError(res) },
        { status: res.status },
      );
    }

    return NextResponse.json(await res.json());
  } catch (error) {
    console.error("GET /api/booking-attempts/[id]", error);
    return NextResponse.json(
      { error: "Erro ao consultar agendamento" },
      { status: 500 },
    );
  }
}