"use client";

import { AsideCard } from "@/components/workspace";
import { DEADLINE_COPY } from "@/constants/order-banner-copy";
import { useCountdown } from "@/hooks/useCountdown";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/date-formatters";
import type { DeadlineKind, NextStep } from "@/lib/orders/next-step";

/** "Nov 28, 2026 · 4d 6h", red in the last 24 hours. */
export function OrderDeadline({ at }: { at: string }): React.JSX.Element {
  const { label, isUrgent } = useCountdown(at);
  return (
    <span title={formatDateTime(at)} className={cn("font-semibold", isUrgent ? "text-danger" : "text-text-primary")}>
      {formatDate(at)} · {label}
    </span>
  );
}

/** The next date of the order and what happens when it passes. Nothing when no date runs. */
export function OrderDeadlineCard({ step }: { step: NextStep }): React.JSX.Element | null {
  if (!step.deadlineAt || !step.deadlineKind) return null;
  const { label, consequence } = DEADLINE_COPY[step.deadlineKind satisfies DeadlineKind];
  return (
    <AsideCard title={label}>
      <p className="text-body">
        <OrderDeadline at={step.deadlineAt} />
      </p>
      <p className="mt-1 text-helper text-text-secondary">{consequence}</p>
    </AsideCard>
  );
}
