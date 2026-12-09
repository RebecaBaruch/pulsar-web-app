import type { BackendSpecialistDetails } from "@/types/backend";
import {
  mapBackendNotifications,
  type ClientNotificationItem,
} from "@/app/client-user/services/notificationMappers";
import { backendFetch } from "./backendClient";
import {
  fetchNotificationsFromBackend,
  fetchUnreadNotificationCountFromBackend,
  NotificationsFetchError,
} from "./notifications";

export { NotificationsFetchError };

export type ClientNotificationsPayload = {
  notifications: ClientNotificationItem[];
  unreadCount: number;
};

async function fetchSpecialistsMap(
  ids: string[],
): Promise<Map<string, BackendSpecialistDetails>> {
  const map = new Map<string, BackendSpecialistDetails>();
  if (ids.length === 0) return map;

  const results = await Promise.all(
    ids.map(async (id) => {
      const res = await backendFetch(`/api/specialists/${id}`);
      if (!res.ok) return null;
      const data = (await res.json()) as BackendSpecialistDetails;
      return { id, data };
    }),
  );

  for (const item of results) {
    if (item?.data) map.set(item.id, item.data);
  }

  return map;
}

export async function fetchClientNotificationsFromBackend(): Promise<ClientNotificationsPayload> {
  const [page, unread] = await Promise.all([
    fetchNotificationsFromBackend({ page: 0, size: 50, unreadOnly: true }),
    fetchUnreadNotificationCountFromBackend(),
  ]);

  const specialistIds = [
    ...new Set(page.content.map((notification) => notification.specialistId)),
  ];
  const specialistById = await fetchSpecialistsMap(specialistIds);
  const notifications = mapBackendNotifications(page.content, specialistById);

  return {
    notifications,
    unreadCount: unread.unreadCount,
  };
}