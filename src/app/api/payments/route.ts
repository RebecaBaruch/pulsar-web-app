import { NextResponse } from "next/server";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import { requireClientSession } from "@/lib/api/server/requireClientSession";
import type {
  CreatePaymentRequest,
  PaymentProcessedResponse,
} from "@/types/backend";

export async function POST(req: Request) {
  const session = await requireClientSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as CreatePaymentRequest;

    if (!body.sessionId || !body.specialistId || !body.paymentMethod) {
      return NextResponse.json(
        { error: "Dados de pagamento incompletos" },
        { status: 400 },
      );
    }

    const res = await backendFetch("/api/payments", {
      method: "POST",
      body: JSON.stringify({
        sessionId: body.sessionId,
        specialistId: body.specialistId,
        paymentMethod: body.paymentMethod,
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: await readBackendError(res) },
        { status: res.status },
      );
    }

    const data = (await res.json()) as PaymentProcessedResponse;
    return NextResponse.json(data);
  } catch (error) {
    console.error("POST /api/payments", error);
    return NextResponse.json(
      { error: "Erro ao criar pagamento" },
      { status: 500 },
    );
  }
}