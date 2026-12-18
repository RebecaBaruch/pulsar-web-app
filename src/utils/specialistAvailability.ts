type AvailabilitySlot = {
  start?: string;
  end?: string;
  isBooked?: boolean;
};

export type DailyAvailabilityPayload = {
  date?: string;
  slots?: AvailabilitySlot[];
};

/** Horários livres a partir de `GET /api/specialists/{id}/availability/{date}`. */
export function timesFromDailyAvailability(data: unknown): string[] {
  if (!data || typeof data !== "object") return [];

  const payload = data as DailyAvailabilityPayload;

  if (Array.isArray(payload.slots)) {
    return payload.slots
      .filter((slot) => slot && !slot.isBooked)
      .map((slot) => {
        const start = slot.start ?? "";
        if (!start) return "";
        return start.length >= 5 ? start.slice(0, 5) : start;
      })
      .filter(Boolean);
  }

  const record = data as Record<string, unknown>;
  if (Array.isArray(record.times)) {
    return record.times.filter((t): t is string => typeof t === "string");
  }

  if (Array.isArray(data)) {
    return data.filter((t): t is string => typeof t === "string" && Boolean(t));
  }

  return [];
}

export function dayHasFreeSlots(data: unknown): boolean {
  return timesFromDailyAvailability(data).length > 0;
}