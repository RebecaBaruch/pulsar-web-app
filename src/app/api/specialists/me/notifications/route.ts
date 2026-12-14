import { NextResponse } from "next/server";
import { requireSpecialistSession } from "@/lib/api/server/requireSpecialistSession";
import {
  fetchSpecialistNotificationsFromBackend,
  NotificationsFetchError,
} from "@/lib/api/server/specialistNotifications";

export async function GET() {
  const session = await requireSpecialistSession();
  if (!session) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const data = await fetchSpecialistNotificationsFromBackend();
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof NotificationsFetchError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    console.error("GET /api/specialists/me/notifications", error);
    return NextResponse.json(
      { error: "Erro ao carregar notificações" },
      { status: 500 },
    );
  }
}