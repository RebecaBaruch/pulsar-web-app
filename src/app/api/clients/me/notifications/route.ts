import { NextResponse } from "next/server";
import { requireClientSession } from "@/lib/api/server/requireClientSession";
import {
  NotificationsFetchError,
  fetchClientNotificationsFromBackend,
} from "@/lib/api/server/clientNotifications";

export async function GET() {
  const session = await requireClientSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const data = await fetchClientNotificationsFromBackend();
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof NotificationsFetchError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("GET /api/clients/me/notifications", error);
    return NextResponse.json(
      { error: "Erro ao carregar notificações" },
      { status: 500 },
    );
  }
}