"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/date-formatters";
import { getOrderStatusConfig } from "@/lib/client-offer";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import type { Order } from "@/types/order.types";

interface PurchaseRowProps {
  order: Order;
}

/** Single purchase row used by the client "My Purchases" page. */
export function PurchaseRow({ order }: PurchaseRowProps): React.JSX.Element {
  const statusConfig = getOrderStatusConfig(order.status);
  const metadata = order.metadata as Record<string, string | number> | null;
  const serviceTitle = metadata?.serviceTitle
    ? String(metadata.serviceTitle)
    : order.title || "Service Order";
  const sellerName =
    order.seller?.email?.split("@")[0] || order.seller?.name || "Freelancer";

  return (
    <Link
      href={`/app/orders/${order.id}`}
      className={cn(
        "block p-6 rounded-2xl bg-white transition-all duration-200",
        "shadow-[4px_4px_8px_#d1d5db,-4px_-4px_8px_#ffffff]",
        "hover:shadow-[6px_6px_12px_#d1d5db,-6px_-6px_12px_#ffffff]"
      )}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: Order Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="font-semibold text-text-primary truncate">
              {serviceTitle}
            </h3>
            <span
              className={cn(
                "px-2.5 py-1 rounded-full text-xs font-medium",
                statusConfig.bgColor,
                statusConfig.color
              )}
            >
              {statusConfig.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm text-text-secondary">
            <div className="flex items-center gap-1.5">
              <Icon path={ICON_PATHS.user} size="sm" />
              <span>{sellerName}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Icon path={ICON_PATHS.calendar} size="sm" />
              <span>{formatDate(order.createdAt)}</span>
            </div>
            {metadata?.deliveryDays && (
              <div className="flex items-center gap-1.5">
                <Icon path={ICON_PATHS.clock} size="sm" />
                <span>{metadata.deliveryDays} days delivery</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Price */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-text-secondary">Amount</p>
            <p className="text-xl font-bold text-primary">
              ${parseFloat(order.amount).toLocaleString()}
            </p>
          </div>
          <Icon path={ICON_PATHS.chevronRight} size="md" className="text-text-secondary" />
        </div>
      </div>
    </Link>
  );
}
