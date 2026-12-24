import { formatLocalDateYmd } from "@/utils/localDate";
import { dayHasFreeSlots } from "@/utils/specialistAvailability";
import { backendFetch } from "@/lib/api/server/backendClient";
import {
  getSessionAccessToken,
  getSessionCookie,
} from "@/auth/services/sessionService";

const MONTH_CACHE_TTL_MS = 3 * 60 * 1000;
const DAY_FETCH_CONCURRENCY = 12;

type MonthCacheEntry = { expiresAt: number; dates: string[] };

const monthResultCache = new Map<string, MonthCacheEntry>();
const monthInflight = new Map<string, Promise<string[]>>();

function monthCacheKey(
  specialistId: string,
  year: number,
  month: number,
  authenticated: boolean,
) {
  return `${specialistId}:${year}-${String(month).padStart(2, "0")}:${authenticated ? "auth" : "anon"}`;
}

async function requestIsAuthenticated(): Promise<boolean> {
  const session = await getSessionCookie();
  return Boolean(getSessionAccessToken(session));
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return [];

  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function worker() {
    for (;;) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) return;
      results[index] = await mapper(items[index], index);
    }
  }

  const workerCount = Math.min(concurrency, items.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return results;
}

async function fetchMonthDatesFromBackend(
  specialistId: string,
  year: number,
  month: number,
): Promise<string[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const daysInMonth = new Date(year, month, 0).getDate();
  const dayIsos: string[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const local = new Date(year, month - 1, day);
    local.setHours(0, 0, 0, 0);
    if (local < today) continue;
    dayIsos.push(formatLocalDateYmd(local));
  }

  const flags = await mapWithConcurrency(
    dayIsos,
    DAY_FETCH_CONCURRENCY,
    async (iso) => {
      const res = await backendFetch(
        `/api/specialists/${specialistId}/availability/${iso}`,
      );
      if (!res.ok) return false;
      const body = await res.json();
      return dayHasFreeSlots(body);
    },
  );

  return dayIsos.filter((_, index) => flags[index]).sort();
}

export async function fetchSpecialistAvailableDatesInMonth(
  specialistId: string,
  year: number,
  month: number,
): Promise<string[]> {
  const authenticated = await requestIsAuthenticated();
  const key = monthCacheKey(specialistId, year, month, authenticated);

  const cached = monthResultCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.dates;
  }

  const inflight = monthInflight.get(key);
  if (inflight) return inflight;

  const task = fetchMonthDatesFromBackend(specialistId, year, month)
    .then((dates) => {
      const ttl =
        !authenticated && dates.length === 0
          ? 30_000
          : MONTH_CACHE_TTL_MS;
      monthResultCache.set(key, {
        dates,
        expiresAt: Date.now() + ttl,
      });
      monthInflight.delete(key);
      return dates;
    })
    .catch((error) => {
      monthInflight.delete(key);
      throw error;
    });

  monthInflight.set(key, task);
  return task;
}