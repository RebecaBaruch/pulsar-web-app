import { NextResponse } from "next/server";
import { backendFetch, readBackendError } from "@/lib/api/server/backendClient";
import { requireClientSession } from "@/lib/api/server/requireClientSession";
import type { CreateReviewRequest } from "@/types/backend";

export async function POST(req: Request) {
  const session = await requireClientSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as CreateReviewRequest;

    if (!body.specialistId || body.rating == null || !body.comment?.trim()) {
      return NextResponse.json(
        { error: "Dados da avaliação incompletos" },
        { status: 400 },
      );
    }

    const res = await backendFetch("/api/reviews", {
      method: "POST",
      body: JSON.stringify({
        specialistId: body.specialistId,
        rating: body.rating,
        comment: body.comment.trim(),
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: await readBackendError(res) },
        { status: res.status },
      );
    }

    const data = await res.json();
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("POST /api/reviews", error);
    return NextResponse.json(
      { error: "Erro ao enviar avaliação" },
      { status: 500 },
    );
  }
}