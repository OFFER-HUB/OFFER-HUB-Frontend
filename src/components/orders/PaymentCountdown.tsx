"use client";

import { useCountdown } from "@/hooks/useCountdown";
import { cn } from "@/lib/cn";

const MINUTE_MS = 60_000;

function plural(value: number, unit: string): string {
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

/** A chip with the time left to pay an order. Nothing when the order has no payment date. */
export function PaymentCountdown({ dueAt }: { dueAt: string | null | undefined }): React.JSX.Element | null {
  const { msLeft, isUrgent, isPast } = useCountdown(dueAt);
  if (msLeft === null) return null;

  const minutes = Math.floor(msLeft / MINUTE_MS);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;

  return (
    <span
      className={cn(
        "inline-flex rounded-full bg-background px-3 py-1 text-helper font-semibold shadow-inset",
        isUrgent ? "text-danger" : "text-text-primary"
      )}
    >
      {isPast ? (
        "Payment time is over"
      ) : (
        <>
          <span aria-hidden="true">{`${h}h ${m}m left`}</span>
          <span className="sr-only">{`Payment due in ${plural(h, "hour")} ${plural(m, "minute")}`}</span>
        </>
      )}
    </span>
  );
}
