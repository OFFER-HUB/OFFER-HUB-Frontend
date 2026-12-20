import { useDisplayPreferences } from "@/stores/display-preferences-store";

function parts(date: Date, timeZone: string, options: Intl.DateTimeFormatOptions): Record<string, string> {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-US", { timeZone, ...options });
  } catch {
    formatter = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options });
  }
  return Object.fromEntries(formatter.formatToParts(date).map((p) => [p.type, p.value]));
}

function renderDate(date: Date): string {
  if (Number.isNaN(date.getTime())) return "Invalid Date";
  const { timezone, dateFormat } = useDisplayPreferences.getState();
  if (dateFormat === "YMD") {
    const p = parts(date, timezone, { year: "numeric", month: "2-digit", day: "2-digit" });
    return `${p.year}-${p.month}-${p.day}`;
  }
  const p = parts(date, timezone, { year: "numeric", month: "short", day: "numeric" });
  return dateFormat === "DMY" ? `${p.day} ${p.month} ${p.year}` : `${p.month} ${p.day}, ${p.year}`;
}

function renderTime(date: Date): string {
  if (Number.isNaN(date.getTime())) return "Invalid Date";
  const { timezone, timeFormat } = useDisplayPreferences.getState();
  const p = parts(date, timezone, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: timeFormat === "24h" ? "h23" : "h12",
  });
  return timeFormat === "24h" ? `${p.hour}:${p.minute}` : `${p.hour}:${p.minute} ${p.dayPeriod}`;
}

export function formatDate(iso: string): string {
  return renderDate(new Date(iso));
}

export function formatTime(iso: string): string {
  return renderTime(new Date(iso));
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Invalid Date";
  return `${renderDate(date)}, ${renderTime(date)}`;
}

export function formatResolutionTime(createdAt: string, resolvedAt: string): string {
  const ms = new Date(resolvedAt).getTime() - new Date(createdAt).getTime();
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;
const MONTH_MS = 30 * DAY_MS;

/** Relative time for feeds ("just now", "5m ago", "3h ago", "2d ago", "Mar 5"). */
export function formatTimeAgo(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Invalid Date";

  const diff = now.getTime() - date.getTime();
  if (diff < MINUTE_MS) return "just now";
  if (diff < HOUR_MS) return `${Math.floor(diff / MINUTE_MS)}m ago`;
  if (diff < DAY_MS) return `${Math.floor(diff / HOUR_MS)}h ago`;
  if (diff < WEEK_MS) return `${Math.floor(diff / DAY_MS)}d ago`;
  if (diff < MONTH_MS) return `${Math.floor(diff / WEEK_MS)}w ago`;
  return renderDate(date);
}
