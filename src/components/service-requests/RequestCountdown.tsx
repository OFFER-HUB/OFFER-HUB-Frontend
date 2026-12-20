"use client";

import { ANSWER_COPY } from "@/constants/service-requests-copy";
import { useCountdown } from "@/hooks/useCountdown";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/date-formatters";

const HOUR_MS = 3_600_000;

/** "41h 20m left to answer". Amber under 6 hours and red under 1. Nothing once it is over. */
export function RequestCountdown({ expiresAt }: { expiresAt: string }): React.JSX.Element | null {
  const { msLeft, isPast } = useCountdown(expiresAt);
  if (msLeft === null || isPast) return null;

  const minutes = Math.max(1, Math.floor(msLeft / 60_000));
  const hours = Math.floor(minutes / 60);
  const tone =
    msLeft < HOUR_MS
      ? "bg-tone-danger-bg text-tone-danger-fg"
      : msLeft < 6 * HOUR_MS
        ? "bg-tone-warning-bg text-tone-warning-fg"
        : "bg-tone-neutral-bg text-tone-neutral-fg";

  return (
    <span
      title={formatDateTime(expiresAt)}
      className={cn("inline-flex shrink-0 rounded-full px-2.5 py-1 text-helper font-semibold", tone)}
    >
      {ANSWER_COPY.timeLeft(hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`)}
    </span>
  );
}
