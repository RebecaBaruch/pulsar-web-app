import { NextResponse } from "next/server";
import { requireClientSession } from "@/lib/api/server/requireClientSession";
import {
  NotificationsFetchError,
  fetchUnreadNotificationCountFromBackend,
} from "@/lib/api/server/notifications";

export async function GET() {
  const session = await requireClientSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const data = await fetchUnreadNotificationCountFromBackend();
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof NotificationsFetchError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("GET /api/notifications/unread/count", error);
    return NextResponse.json(
      { error: "Erro ao carregar contador de notificações" },
      { status: 500 },
    );
  }
}