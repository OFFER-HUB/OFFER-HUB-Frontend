"use client";

import { useEffect, useState } from "react";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export interface Countdown {
  /** Null when there is no date to count to. Never negative. */
  msLeft: number | null;
  /** "4d 6h", "6h 20m" or "12m". "Overdue" once the date passed. */
  label: string | null;
  /** Less than 24 hours left. */
  isUrgent: boolean;
  isPast: boolean;
}

export function formatTimeLeft(ms: number): string {
  const minutes = Math.floor(ms / MINUTE_MS);
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  if (hours >= 1) return `${hours}h ${minutes % 60}m`;
  return `${Math.max(1, minutes)}m`;
}

/** Time left until an ISO date. Updates every minute, and every second in the last hour. */
export function useCountdown(targetIso: string | null | undefined): Countdown {
  const [now, setNow] = useState(() => Date.now());
  const target = targetIso ? Date.parse(targetIso) : NaN;
  const msLeft = Number.isNaN(target) ? null : Math.max(0, target - now);
  const interval = msLeft === null || msLeft === 0 ? null : msLeft < HOUR_MS ? 1_000 : MINUTE_MS;

  useEffect(() => {
    if (interval === null) return;
    const timer = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);

  if (msLeft === null) return { msLeft, label: null, isUrgent: false, isPast: false };
  const isPast = msLeft === 0;
  return { msLeft, label: isPast ? "Overdue" : formatTimeLeft(msLeft), isUrgent: msLeft < DAY_MS, isPast };
}
