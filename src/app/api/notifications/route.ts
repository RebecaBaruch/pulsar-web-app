import { NextRequest, NextResponse } from "next/server";
import { requireClientSession } from "@/lib/api/server/requireClientSession";
import {
  NotificationsFetchError,
  fetchNotificationsFromBackend,
} from "@/lib/api/server/notifications";

export async function GET(request: NextRequest) {
  const session = await requireClientSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const page = Number(searchParams.get("page") ?? "0");
  const size = Number(searchParams.get("size") ?? "20");
  const unreadOnly = searchParams.get("unreadOnly") === "true";

  try {
    const data = await fetchNotificationsFromBackend({
      page: Number.isFinite(page) ? page : 0,
      size: Number.isFinite(size) ? size : 20,
      unreadOnly,
    });
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof NotificationsFetchError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("GET /api/notifications", error);
    return NextResponse.json(
      { error: "Erro ao carregar notificações" },
      { status: 500 },
    );
  }
}