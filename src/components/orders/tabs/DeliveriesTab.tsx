import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import type { UseOrderDeliveriesResult } from "@/hooks/useOrderDeliveries";
import { formatDate } from "@/lib/date-formatters";
import { hasDelivery } from "@/lib/orders/panel-state";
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
  return (
    <div className="space-y-4">
      {data.deliveries.map((delivery) => (
        <DeliverySummaryCard key={delivery.id} delivery={delivery} />
      ))}
    </div>
  );
}
