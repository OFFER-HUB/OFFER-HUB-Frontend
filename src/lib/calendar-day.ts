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

/** The moment of that day at the current time, so "5 days from now" is 5 days for the API, not 4 or 6. */
export function dayToIso(day: string, now: Date = new Date()): string {
  const days = Math.round((parseDay(day).getTime() - parseDay(toDay(now)).getTime()) / DAY_MS);
  return new Date(now.getTime() + days * DAY_MS).toISOString();
}
