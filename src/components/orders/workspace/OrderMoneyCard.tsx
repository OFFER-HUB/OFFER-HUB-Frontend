import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { AsideCard } from "@/components/workspace";
import { explorerUrl } from "@/lib/explorer";
import { formatUsdc } from "@/lib/money";
import type { ViewerRole } from "@/lib/orders/next-step";
import type { Order, OrderStatus } from "@/types/order.types";

/** The contract holds the payment in these. */
const HELD: ReadonlySet<OrderStatus> = new Set<OrderStatus>([
  "ESCROW_FUNDED",
  "IN_PROGRESS",
  "DELIVERED",
  "REVISION_REQUESTED",
  "DISPUTED",
  "RELEASE_REQUESTED",
  "REFUND_REQUESTED",
]);

export function amountLabel(order: Order): "In escrow" | "Order amount" {
  return HELD.has(order.status) ? "In escrow" : "Order amount";
}

interface OrderMoneyCardProps {
  order: Order;
  viewer: ViewerRole | null;
}

/** What the order costs, what reaches the freelancer, and the contract that holds it. */
export function OrderMoneyCard({ order, viewer }: OrderMoneyCardProps): React.JSX.Element {
  const fees = order.feeBreakdown;
  const contractId = order.escrow?.trustlessContractId;

  return (
    <AsideCard title="Money">
      <dl className="space-y-3 text-body">
        <div>
          <dt className="text-helper text-text-secondary">{amountLabel(order)}</dt>
          <dd className="text-title font-bold text-text-primary">{formatUsdc(order.amount)}</dd>
        </div>
        {fees && (
          <div>
            <dt className="text-helper text-text-secondary">
              {viewer === "seller" ? "You receive" : "Freelancer receives"}
            </dt>
            <dd className="font-semibold text-text-primary">{formatUsdc(fees.payoutAmount)}</dd>
            <dd className="text-helper text-text-secondary">
              After the {fees.platformFeePercent}% OfferHub fee and the {fees.trustlessWorkFeePercent}% contract fee
            </dd>
          </div>
        )}
      </dl>
      {contractId ? (
        <a
          href={explorerUrl("contract", contractId)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-body font-semibold text-primary hover:underline"
        >
          View contract
          <Icon path={ICON_PATHS.externalLink} size="sm" />
        </a>
      ) : (
        <p className="mt-3 text-helper text-text-secondary">Contract not created yet</p>
      )}
    </AsideCard>
  );
}
