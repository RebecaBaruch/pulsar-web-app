import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/server/requireSession";
import {
  NotificationsFetchError,
  markNotificationReadOnBackend,
} from "@/lib/api/server/notifications";

type RouteContext = {
  params: Promise<{ notificationId: string }>;
};

export async function PATCH(_request: Request, context: RouteContext) {
  const session = await requireSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { notificationId } = await context.params;

  try {
    await markNotificationReadOnBackend(notificationId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof NotificationsFetchError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("PATCH /api/notifications/[notificationId]/read", error);
    return NextResponse.json(
      { error: "Erro ao marcar notificação como lida" },
      { status: 500 },
    );
  }
}