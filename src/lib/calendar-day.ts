/**
 * Calendar days ("2026-12-05") in the viewer's time zone, for date pickers.
 * `new Date("2026-12-05")` is midnight UTC, which is still the 4th in the Americas.
 */
const DAY_MS = 24 * 60 * 60 * 1000;

export function parseDay(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toDay(date: Date): string {
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function dayFromNow(days: number, now: Date = new Date()): string {
  return toDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
}

/** Whole days from today to that day. */
export function daysUntil(day: string, now: Date = new Date()): number {
  return Math.round((parseDay(day).getTime() - parseDay(toDay(now)).getTime()) / DAY_MS);
}

/** The moment of that day at the current time, so "5 days from now" is 5 days for the API, not 4 or 6. */
export function dayToIso(day: string, now: Date = new Date()): string {
  return new Date(now.getTime() + daysUntil(day, now) * DAY_MS).toISOString();
}

/** The last second of that day for the viewer, so a deadline covers the whole day. */
export function endOfDayIso(day: string): string {
  const date = parseDay(day);
  date.setHours(23, 59, 59, 0);
  return date.toISOString();
}
