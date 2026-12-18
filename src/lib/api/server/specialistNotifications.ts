import {
  fetchNotificationsFromBackend,
  fetchUnreadNotificationCountFromBackend,
  NotificationsFetchError,
} from "./notifications";
import {
  mapBackendSpecialistNotification,
  mapBackendSpecialistNotifications,
  type SpecialistNotificationItem,
} from "@/app/specialist-user/services/specialistNotificationMappers";

export { NotificationsFetchError };

export type SpecialistNotificationsPayload = {
  notifications: SpecialistNotificationItem[];
  unreadCount: number;
};

export async function fetchSpecialistNotificationsFromBackend(): Promise<SpecialistNotificationsPayload> {
  const [page, unread] = await Promise.all([
    fetchNotificationsFromBackend({ page: 0, size: 30 }),
    fetchUnreadNotificationCountFromBackend(),
  ]);
  const notifications = mapBackendSpecialistNotifications(page.content);
  const hiddenUnreadOnPage = page.content.filter(
    (item) => !item.read && mapBackendSpecialistNotification(item) === null,
  ).length;
  const unreadCount = Math.max(0, unread.unreadCount - hiddenUnreadOnPage);
  return {
    notifications,
    unreadCount: notifications.length === 0 ? 0 : unreadCount,
  };
}