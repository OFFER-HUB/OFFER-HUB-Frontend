import { CHECKOUT_COPY as COPY } from "@/constants/checkout-copy";
import { useCountdown } from "@/hooks/useCountdown";
import { formatDateTime } from "@/lib/date-formatters";
import { formatUsdc } from "@/lib/money";
import type { Order } from "@/types/order.types";

interface CheckoutSummaryProps {
  order: Order;
  counterpartName: string;
}

function Row({ term, children }: { term: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
      <dt className="text-helper text-text-secondary">{term}</dt>
      <dd className="text-body text-text-primary">{children}</dd>
    </div>
  );
}

/** What the client pays, who pays the fees, what reaches the freelancer and by when. */
export function CheckoutSummary({ order, counterpartName }: CheckoutSummaryProps): React.JSX.Element {
  const fees = order.feeBreakdown;
  const { label, isPast } = useCountdown(order.paymentDueAt);

  return (
    <dl aria-label={COPY.summaryLabel} className="space-y-2">
      <Row term={COPY.orderPrice}>
        <span className="font-bold">{formatUsdc(order.amount)}</span>
      </Row>
      {fees && (
        <>
          <Row term={COPY.fees}>{COPY.feeValue(formatUsdc(fees.platformFee), formatUsdc(fees.trustlessWorkFee))}</Row>
          <Row term={COPY.receives(counterpartName)}>
            <span className="font-semibold">{formatUsdc(fees.payoutAmount)}</span>
          </Row>
        </>
      )}
      {order.paymentDueAt && (
        <Row term={COPY.payBy}>
          {formatDateTime(order.paymentDueAt)}
          {!isPast && label && <span className="block text-right text-helper text-text-secondary">{COPY.timeLeft(label)}</span>}
        </Row>
      )}
    </dl>
  );
}
