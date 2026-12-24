import { NextResponse } from "next/server";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import { requireClientSession } from "@/lib/api/server/requireClientSession";
import type { CreateBookingAttemptRequest } from "@/types/backend";

export async function POST(req: Request) {
  const session = await requireClientSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const idempotencyKey = req.headers.get("Idempotency-Key")?.trim();
  if (!idempotencyKey) {
    return NextResponse.json(
      { error: "Idempotency-Key é obrigatório" },
      { status: 400 },
    );
  }

  try {
    const body = (await req.json()) as CreateBookingAttemptRequest;

    if (!body.specialistId || !body.startAt || !body.endAt || !body.paymentMethod) {
      return NextResponse.json(
        { error: "Dados do agendamento incompletos" },
        { status: 400 },
      );
    }

    const res = await backendFetch("/api/booking-attempts", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({
        specialistId: body.specialistId,
        startAt: body.startAt,
        endAt: body.endAt,
        paymentMethod: body.paymentMethod,
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: await readBackendError(res) },
        { status: res.status },
      );
    }

    return NextResponse.json(await res.json(), { status: res.status });
  } catch (error) {
    console.error("POST /api/booking-attempts", error);
    return NextResponse.json(
      { error: "Erro ao iniciar agendamento" },
      { status: 500 },
    );
  }
}