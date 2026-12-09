import { backendFetch, readBackendError } from "./backendClient";
import type {
  BackendNotificationsPage,
  BackendUnreadNotificationCount,
} from "@/types/backend";

export class NotificationsFetchError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "NotificationsFetchError";
  }
}

async function assertOk(res: Response, fallback: string) {
  if (res.status === 401 || res.status === 403) {
    throw new NotificationsFetchError(
      "Sessão expirada ou sem permissão.",
      401,
    );
  }
  if (!res.ok) {
    throw new NotificationsFetchError(
      (await readBackendError(res)) || fallback,
      res.status >= 400 && res.status < 600 ? res.status : 502,
    );
  }
}

export async function fetchNotificationsFromBackend(params?: {
  page?: number;
  size?: number;
  unreadOnly?: boolean;
}): Promise<BackendNotificationsPage> {
  const search = new URLSearchParams();
  if (params?.page != null) search.set("page", String(params.page));
  if (params?.size != null) search.set("size", String(params.size));
  if (params?.unreadOnly) search.set("unreadOnly", "true");

  const query = search.toString();
  const path = query ? `/api/notifications?${query}` : "/api/notifications";
  const res = await backendFetch(path);
  await assertOk(res, "Não foi possível carregar as notificações.");
  return res.json();
}

export async function fetchUnreadNotificationCountFromBackend(): Promise<BackendUnreadNotificationCount> {
  const res = await backendFetch("/api/notifications/unread/count");
  await assertOk(res, "Não foi possível carregar o contador de notificações.");
  return res.json();
}

export async function markNotificationReadOnBackend(
  notificationId: string,
): Promise<void> {
  const res = await backendFetch(`/api/notifications/${notificationId}/read`, {
    method: "PATCH",
  });
  await assertOk(res, "Não foi possível marcar a notificação como lida.");
}

export async function markAllNotificationsReadOnBackend(): Promise<void> {
  const res = await backendFetch("/api/notifications/read-all", {
    method: "PATCH",
  });
  await assertOk(res, "Não foi possível marcar as notificações como lidas.");
}