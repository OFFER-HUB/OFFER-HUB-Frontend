import { Card } from "@/components/ui/Card";
import { parseAverageRating } from "@/lib/marketplace-display";
import { formatUsdc } from "@/lib/money";
import type { Service, ServiceOrder } from "@/types/service.types";

interface ServiceStatsCardProps {
  service: Pick<Service, "totalOrders" | "averageRating">;
  /** Null while loading or when they could not be loaded. */
  orders: ServiceOrder[] | null;
  activeOrders: number;
}

/** Real numbers only: a metric we don't have is left out, not shown as zero. */
export function ServiceStatsCard({ service, orders, activeOrders }: ServiceStatsCardProps): React.JSX.Element {
  const rating = parseAverageRating(service.averageRating);
  // CLOSED is an old status that can also mean refunded, so it doesn't count as revenue
  const revenue = orders
    ?.filter((order) => order.status === "COMPLETED" || order.status === "RELEASED")
    .reduce((sum, order) => sum + Number(order.price), 0);

  const rows = [
    { label: "Total orders", value: String(service.totalOrders) },
    revenue ? { label: "Revenue", value: formatUsdc(revenue) } : null,
    orders ? { label: "Active orders", value: String(activeOrders) } : null,
    rating !== null ? { label: "Rating", value: rating.toFixed(1) } : null,
  ].filter((row) => row !== null);

  return (
    <Card>
      <h2 className="mb-4 text-lg font-semibold text-text-primary">Statistics</h2>
      {service.totalOrders === 0 ? (
        <p className="text-body text-text-secondary">Stats appear after your first order.</p>
      ) : (
        <dl className="space-y-3">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-3">
              <dt className="text-text-secondary">{row.label}</dt>
              <dd className="font-semibold text-text-primary">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}
