import type {
  BackendNotification,
  BackendNotificationType,
  BackendSpecialistDetails,
} from "@/types/backend";
import { specialistTypeLabel } from "@/utils/specialistTypeLabel";

export type ClientNotificationType =
  | "session_rescheduled"
  | "session_review"
  | "session_cancelled";

export type ClientNotificationItem = {
  id: string;
  type: ClientNotificationType;
  title: string;
  message: string;
  professionalName: string;
  professionalRole?: string;
  credentialCode?: string;
  profilePic?: string;
  sessionId: string;
  specialistId: string;
  sessionDate?: string;
  sessionTime?: string;
  createdAt: string;
  read: boolean;
};

const PLACEHOLDER_AVATAR =
  "https://ui-avatars.com/api/?background=e5e7eb&color=1f2937&name=";

function specialistImageUrl(
  details: BackendSpecialistDetails | undefined,
  name: string,
): string | undefined {
  const b64 = details?.presentation?.base64Image;
  if (b64?.startsWith("data:")) return b64;
  if (b64 && b64.length > 20) return `data:image/jpeg;base64,${b64}`;
  if (name) {
    return `${PLACEHOLDER_AVATAR}${encodeURIComponent(name)}`;
  }
  return undefined;
}

function mapNotificationType(
  type: BackendNotificationType,
): ClientNotificationType | null {
  switch (type) {
    case "SESSION_REVIEW_REQUESTED":
      return "session_review";
    case "SESSION_CANCELLED_BY_SPECIALIST":
      return "session_cancelled";
    case "SESSION_RESCHEDULED":
      return "session_rescheduled";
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

export function mapBackendNotification(
  notification: BackendNotification,
  specialist?: BackendSpecialistDetails,
): ClientNotificationItem | null {
  const type = mapNotificationType(notification.type);
  if (!type) return null;

  const professionalName = specialist?.name?.trim() || "Especialista";
  const { sessionDate, sessionTime } = parseSessionDateTimeFromMessage(
    notification.message,
  );

  return {
    id: notification.id,
    type,
    title: notification.title,
    message: notification.message,
    professionalName,
    professionalRole: specialistTypeLabel(specialist?.specialistType),
    credentialCode: specialist?.registrationNumber,
    profilePic: specialistImageUrl(specialist, professionalName),
    sessionId: notification.sessionId,
    specialistId: notification.specialistId,
    sessionDate,
    sessionTime,
    createdAt: notification.createdAt,
    read: notification.read,
  };
}

export function mapBackendNotifications(
  items: BackendNotification[],
  specialistById: Map<string, BackendSpecialistDetails>,
): ClientNotificationItem[] {
  return items
    .map((item) =>
      mapBackendNotification(item, specialistById.get(item.specialistId)),
    )
    .filter((item): item is ClientNotificationItem => item != null);
}