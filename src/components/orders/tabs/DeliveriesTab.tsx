import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import type { UseOrderDeliveriesResult } from "@/hooks/useOrderDeliveries";
import { formatDate } from "@/lib/date-formatters";
import { ORDER_MILESTONES_COPY as COPY } from "@/constants/order-milestones-copy";
import { orderMilestones } from "@/lib/orders/milestones";
import { hasDelivery } from "@/lib/orders/panel-state";
import type { Delivery } from "@/types/delivery.types";
import { TERMINAL_ORDER_STATUSES, type Order } from "@/types/order.types";
import { DeliverySummaryCard } from "./DeliverySummaryCard";
import { TabSkeleton } from "./TabSkeleton";

interface DeliveriesTabProps {
  order: Order;
  data: UseOrderDeliveriesResult;
  isSeller: boolean;
  freelancerName: string;
  /** Missing while the freelancer can't deliver. */
  onSubmitDelivery?: () => void;
}

function emptyText({ order, isSeller, freelancerName }: DeliveriesTabProps): string {
  if (hasDelivery(order)) {
    const when = order.deliveredAt ? ` on ${formatDate(order.deliveredAt)}` : "";
    return `The work was marked as delivered${when}. Its files are in the Files tab.`;
  }
  if (isSeller) return "You haven't delivered yet.";
  const isWaiting = order.deliveryDueAt && !TERMINAL_ORDER_STATUSES.has(order.status);
  return isWaiting
    ? `No deliveries yet. The delivery from ${freelancerName} is due ${formatDate(order.deliveryDueAt ?? "")}.`
    : "No deliveries yet.";
}

/**
 * On an order paid in milestones each milestone has its own deliveries,
 * numbered from #1 (OFFER-HUB-API#500): they are shown under it, in escrow order.
 */
function MilestoneDeliveries({ order, deliveries }: { order: Order; deliveries: Delivery[] }): React.JSX.Element {
  const milestones = orderMilestones(order);
  const known = new Set(milestones.map((m) => m.id));
  const others = deliveries.filter((d) => !d.milestoneId || !known.has(d.milestoneId));
  return (
    <div className="space-y-6">
      {milestones.map((milestone, index) => {
        const own = deliveries.filter((d) => d.milestoneId === milestone.id);
        if (own.length === 0 && milestone.status !== "RELEASED" && index > 0 && milestones[index - 1].status !== "RELEASED") {
          return null;
        }
        return (
          <section key={milestone.id} aria-label={COPY.deliveries.group(index + 1, milestones.length, milestone.title)} className="space-y-3">
            <div>
              <h3 className="text-body font-semibold text-text-primary">
                {COPY.deliveries.group(index + 1, milestones.length, milestone.title)}
              </h3>
              {milestone.status === "RELEASED" && <p className="text-helper text-success">{COPY.deliveries.paid}</p>}
            </div>
            {own.length === 0 ? (
              <Card elevation="inset" padding="sm">
                <p className="text-helper text-text-secondary">{COPY.deliveries.none}</p>
              </Card>
            ) : (
              own.map((delivery) => <DeliverySummaryCard key={delivery.id} delivery={delivery} />)
            )}
          </section>
        );
      })}
      {others.length > 0 && (
        <section aria-label={COPY.deliveries.other} className="space-y-3">
          <h3 className="text-body font-semibold text-text-primary">{COPY.deliveries.other}</h3>
          {others.map((delivery) => (
            <DeliverySummaryCard key={delivery.id} delivery={delivery} />
          ))}
        </section>
      )}
    </div>
  );
}

export function DeliveriesTab(props: DeliveriesTabProps): React.JSX.Element {
  const { data, isSeller, onSubmitDelivery, order } = props;
  if (data.isLoading) return <TabSkeleton label="Loading deliveries…" />;
  if (data.hasError && data.deliveries.length === 0) {
    return (
      <ErrorState variant="inline" message="Couldn't load deliveries." retryLabel="Retry" onRetry={() => void data.refetch()} />
    );
  }
  if (data.deliveries.length === 0) {
    return (
      <Card className="space-y-4">
        <p className="text-body text-text-primary">{emptyText(props)}</p>
        {isSeller && onSubmitDelivery && !hasDelivery(order) && (
          <Button type="button" variant="secondary" onClick={onSubmitDelivery}>Submit delivery</Button>
        )}
      </Card>
    );
  }
  if (orderMilestones(order).length > 0) return <MilestoneDeliveries order={order} deliveries={data.deliveries} />;
  return (
    <div className="space-y-4">
      {data.deliveries.map((delivery) => (
        <DeliverySummaryCard key={delivery.id} delivery={delivery} />
      ))}
    </div>
  );
}
