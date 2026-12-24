/** `YYYY-MM-DD` no fuso local (evita `toISOString()` deslocar o dia). */
export function formatLocalDateYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Interpreta `YYYY-MM-DD` no fuso local. */
export function parseLocalDateYmd(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setHours(0, 0, 0, 0);
  return date;
}

/** Preferência: hoje, senão o primeiro dia disponível a partir de hoje. */
export function pickDefaultAvailableDateYmd(dates: string[]): string | null {
  if (dates.length === 0) return null;

  const today = formatLocalDateYmd(new Date());
  if (dates.includes(today)) return today;

  const sorted = [...dates].sort();
  return sorted.find((iso) => iso >= today) ?? sorted[0] ?? null;
}