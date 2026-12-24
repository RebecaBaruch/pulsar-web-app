import { NextResponse } from "next/server";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import { requireClientSession } from "@/lib/api/server/requireClientSession";
import type { CreatePaymentRequest } from "@/types/backend";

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

    const raw = await res.text();
    let parsed: unknown;

    try {
      parsed = raw ? JSON.parse(raw) : null;
    } catch {
      parsed = raw.replace(/"/g, "").trim();
    }

    if (
      parsed &&
      typeof parsed === "object" &&
      "paymentUrl" in parsed &&
      typeof (parsed as { paymentUrl?: unknown }).paymentUrl === "string" &&
      (parsed as { paymentUrl: string }).paymentUrl
    ) {
      return NextResponse.json(parsed);
    }

    let paymentId: string | undefined;

    if (typeof parsed === "string") {
      paymentId = parsed;
    } else if (parsed && typeof parsed === "object") {
      const record = parsed as { paymentId?: string; id?: string };
      paymentId = record.paymentId ?? record.id;
    }

    if (!paymentId) {
      return NextResponse.json(
        { error: "Resposta de pagamento inválida" },
        { status: 502 },
      );
    }

    return NextResponse.json({ paymentId });
  } catch (error) {
    console.error("POST /api/payments", error);
    return NextResponse.json(
      { error: "Erro ao criar pagamento" },
      { status: 500 },
    );
  }
}