import type { TimeRange } from "./types";

const TIME_PATTERN = /^\d{2}:\d{2}$/;

function toMinutes(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function isValidTimeValue(value: string): boolean {
  if (!TIME_PATTERN.test(value)) return false;
  const [h, m] = value.split(":").map(Number);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

export function isValidAvailabilityRange(start: string, end: string): boolean {
  if (!isValidTimeValue(start) || !isValidTimeValue(end)) return false;
  return toMinutes(start) < toMinutes(end);
}

function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  const a0 = toMinutes(aStart);
  const a1 = toMinutes(aEnd);
  const b0 = toMinutes(bStart);
  const b1 = toMinutes(bEnd);
  return a0 < b1 && b0 < a1;
}

export function timeRangeIsSaveable(
  ranges: TimeRange[],
  rangeId: string,
  start: string,
  end: string,
  baseline?: { start: string; end: string },
): boolean {
  if (!isValidAvailabilityRange(start, end)) return false;

  if (
    baseline &&
    start === baseline.start &&
    end === baseline.end
  ) {
    return false;
  }

  return !ranges.some((range) => {
    if (range.id === rangeId) return false;
    if (!isValidAvailabilityRange(range.start, range.end)) return false;
    return rangesOverlap(start, end, range.start, range.end);
  });
}