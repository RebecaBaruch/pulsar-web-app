import type {
  BackendNotification,
  BackendNotificationType,
} from "@/types/backend";

export type SpecialistNotificationType =
  | "session_scheduled"
  | "session_rescheduled"
  | "session_cancelled"
  | "session_completion_requested"
  | "session_review_requested";

export type SpecialistNotificationItem = {
  id: string;
  type: SpecialistNotificationType;
  title: string;
  message: string;
  clientName: string;
  sessionDate?: string;
  sessionTime?: string;
  createdAt: string;
  read: boolean;
};

function mapNotificationType(
  type: BackendNotificationType,
): SpecialistNotificationType | null {
  switch (type) {
    case "SESSION_SCHEDULED":
      return "session_scheduled";
    case "SESSION_RESCHEDULED":
      return "session_rescheduled";
    case "SESSION_CANCELLED_BY_CLIENT":
    case "SESSION_CANCELLED_BY_SPECIALIST":
      return "session_cancelled";
    case "SESSION_COMPLETION_REQUESTED":
      return "session_completion_requested";
    case "SESSION_REVIEW_REQUESTED":
      return "session_review_requested";
    default:
      return null;
  }
}

function parseSessionDateTimeFromMessage(message: string): {
  sessionDate?: string;
  sessionTime?: string;
} {
  const match = message.match(/(\d{2})\/(\d{2})\/(\d{4}) às (\d{2}:\d{2})/);
  if (!match) return {};
  const [, day, month, year, time] = match;
  return { sessionDate: `${year}-${month}-${day}`, sessionTime: time };
}

function parseClientName(message: string): string {
  const bold = message.match(/\*([^*]+)\*/);
  if (bold?.[1]?.trim()) return bold[1].trim();

  const scheduled = message.match(/^(.+?)\s+marcou\s+uma\s+sessão/i);
  if (scheduled?.[1]?.trim()) return scheduled[1].trim();

  const cancelled = message.match(/^(.+?)\s+cancelou/i);
  if (cancelled?.[1]?.trim()) return cancelled[1].trim();

  return "Cliente";
}

export function mapBackendSpecialistNotification(
  notification: BackendNotification,
): SpecialistNotificationItem | null {
  const type = mapNotificationType(notification.type);
  if (!type) return null;

  const { sessionDate, sessionTime } = parseSessionDateTimeFromMessage(
    notification.message,
  );

  return {
    id: notification.id,
    type,
    title: notification.title,
    message: notification.message,
    clientName: parseClientName(notification.message),
    sessionDate,
    sessionTime,
    createdAt: notification.createdAt,
    read: notification.read,
  };
}

export function mapBackendSpecialistNotifications(
  items: BackendNotification[],
): SpecialistNotificationItem[] {
  return items
    .map(mapBackendSpecialistNotification)
    .filter((item): item is SpecialistNotificationItem => item != null);
}