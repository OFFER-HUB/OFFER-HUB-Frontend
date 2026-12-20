"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useModeStore } from "@/stores/mode-store";
import { useAuthStore } from "@/stores/auth-store";
import { getMyPurchases } from "@/lib/api/orders";
import type { Order, OrderStatus } from "@/types/order.types";
import { ORDER_STATUS, toDisplayStatus } from "@/constants/status-map";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Icon, ICON_PATHS, LoadingSpinner } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/date-formatters";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { pageTitle } from "@/lib/page-title";
import { formatUsdc } from "@/lib/money";

const FILTER_STATUSES: OrderStatus[] = [
  "ORDER_CREATED",
  "IN_PROGRESS",
  "DELIVERED",
  "REVISION_REQUESTED",
  "DISPUTED",
  "COMPLETED",
  "REFUNDED",
  "CANCELLED",
  "EXPIRED",
];

export default function ClientPurchasesPage() {
  const { setMode } = useModeStore();
  const { token } = useAuthStore();

  const [purchases, setPurchases] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    setMode("client");
  }, [setMode]);

  useEffect(() => {
    async function fetchPurchases() {
      if (!token) return;

      setIsLoading(true);
      setError(null);

      try {
        const response = await getMyPurchases(token, {
          status: statusFilter || undefined,
          limit: 50,
        });
        setPurchases(response.data);
      } catch (err) {
        console.error("Failed to fetch purchases:", err);
        setError(err instanceof Error ? err.message : "Failed to load your orders");
      } finally {
        setIsLoading(false);
      }
    }

    fetchPurchases();
  }, [token, statusFilter]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">{pageTitle("client", "Services you hired")}</h1>
          <p className="text-text-secondary mt-1">Orders that came from a freelancer&apos;s service</p>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={cn(
              "px-4 py-2 rounded-xl bg-background text-text-primary text-sm",
              "shadow-[inset_2px_2px_4px_#d1d5db,inset_-2px_-2px_4px_#ffffff]",
              "focus:outline-none"
            )}
          >
            <option value="">All statuses</option>
            {FILTER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {ORDER_STATUS[status].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <LoadingSpinner className="text-primary" />
        </div>
      ) : error ? (
        <EmptyState
          icon={ICON_PATHS.alertCircle}
          message={error}
        />
      ) : purchases.length === 0 ? (
        <EmptyState
          icon={ICON_PATHS.shoppingCart}
          message={statusFilter ? "No orders match this filter" : "You haven't hired any services yet"}
          linkHref="/marketplace/services"
          linkText="Browse Services"
        />
      ) : (
        <div className="space-y-4">
          {purchases.map((order) => {
            const metadata = order.metadata as Record<string, any> | null;
            const serviceTitle = metadata?.serviceTitle || order.title || "Service";
            const sellerName = getMarketplaceUserDisplayName(order.seller);

            return (
              <Link
                key={order.id}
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
                    <div className="flex flex-col items-start gap-2 mb-2 sm:flex-row sm:items-center sm:gap-3">
                      <h3 className="max-w-full font-semibold text-text-primary truncate">
                        {serviceTitle}
                      </h3>
                      <StatusBadge kind="order" status={toDisplayStatus(order)} />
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
                        {formatUsdc(order.amount, { compact: true })}
                      </p>
                    </div>
                    <Icon path={ICON_PATHS.chevronRight} size="md" className="text-text-secondary" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
