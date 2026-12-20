import { Card } from "@/components/ui/Card";
import { amountLabel } from "@/components/orders/workspace/OrderMoneyCard";
import { OrderDeadline } from "@/components/orders/workspace/OrderDeadlineCard";
import { DEADLINE_COPY } from "@/constants/order-banner-copy";
import { formatUsdc } from "@/lib/money";
import type { NextStep } from "@/lib/orders/next-step";
import type { Order } from "@/types/order.types";

/** Money and deadline in two rows, under the banner on phones. */
export function OrderAsideSummary({ order, step }: { order: Order; step: NextStep }): React.JSX.Element {
  return (
    <Card padding="sm">
      <dl className="space-y-2 text-body">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-text-secondary">{amountLabel(order)}</dt>
          <dd className="font-semibold text-text-primary">{formatUsdc(order.amount)}</dd>
        </div>
        {step.deadlineAt && step.deadlineKind && (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-text-secondary">{DEADLINE_COPY[step.deadlineKind].label}</dt>
            <dd className="text-right">
              <OrderDeadline at={step.deadlineAt} />
            </dd>
          </div>
        )}
      </dl>
    </Card>
  );
}
