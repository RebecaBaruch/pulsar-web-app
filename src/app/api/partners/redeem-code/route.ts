import { NextResponse } from "next/server";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import { requireClientSession } from "@/lib/api/server/requireClientSession";
import type { RedeemPartnerCodeRequest } from "@/types/backend";

export async function POST(req: Request) {
  const session = await requireClientSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as RedeemPartnerCodeRequest;
    if (!body.code?.trim()) {
      return NextResponse.json(
        { error: "Informe o código do benefício" },
        { status: 400 },
      );
    }

    const res = await backendFetch("/api/partners/redeem-code", {
      method: "POST",
      body: JSON.stringify({ code: body.code.trim() }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: await readBackendError(res) },
        { status: res.status },
      );
    }

    return new NextResponse(null, { status: 200 });
  } catch (error) {
    console.error("POST /api/partners/redeem-code", error);
    return NextResponse.json(
      { error: "Erro ao ativar benefício" },
      { status: 500 },
    );
  }
}