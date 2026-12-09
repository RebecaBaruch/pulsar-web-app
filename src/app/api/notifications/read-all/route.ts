import { NextResponse } from "next/server";
import { requireClientSession } from "@/lib/api/server/requireClientSession";
import {
  NotificationsFetchError,
  markAllNotificationsReadOnBackend,
} from "@/lib/api/server/notifications";

export async function PATCH() {
  const session = await requireClientSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    await markAllNotificationsReadOnBackend();
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof NotificationsFetchError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("PATCH /api/notifications/read-all", error);
    return NextResponse.json(
      { error: "Erro ao marcar notificações como lidas" },
      { status: 500 },
    );
  }
}