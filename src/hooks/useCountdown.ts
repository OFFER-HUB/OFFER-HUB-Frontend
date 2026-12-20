"use client";

import { useEffect, useState } from "react";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export interface Countdown {
  /** Null when there is no date to count to. Never negative. */
  msLeft: number | null;
  /** Less than 24 hours left. */
  isUrgent: boolean;
  isPast: boolean;
}

/** Time left until an ISO date, updated every minute. */
export function useCountdown(targetIso: string | null | undefined): Countdown {
  const [now, setNow] = useState(() => Date.now());
  const target = targetIso ? Date.parse(targetIso) : NaN;
  const hasTarget = !Number.isNaN(target);

  useEffect(() => {
    if (!hasTarget) return;
    const timer = setInterval(() => setNow(Date.now()), MINUTE_MS);
    return () => clearInterval(timer);
  }, [hasTarget]);

  if (!hasTarget) return { msLeft: null, isUrgent: false, isPast: false };
  const msLeft = Math.max(0, target - now);
  return { msLeft, isUrgent: msLeft < DAY_MS, isPast: msLeft === 0 };
}
