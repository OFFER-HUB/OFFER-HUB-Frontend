"use client";

import { useCallback, useEffect, useState } from "react";
import { useModeStore } from "@/stores/mode-store";
import { useAuthStore } from "@/stores/auth-store";
import { getMyPurchases } from "@/lib/api/orders";
import type { Order } from "@/types/order.types";
import { EmptyState } from "@/components/ui/EmptyState";
import { ICON_PATHS } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { PurchaseRow } from "@/components/orders/PurchaseRow";

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "ORDER_CREATED", label: "Created" },
  { value: "FUNDS_RESERVED", label: "Funds Reserved" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "COMPLETED", label: "Completed" },
  { value: "REFUNDED", label: "Refunded" },
  { value: "CANCELLED", label: "Cancelled" },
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

  const fetchPurchases = useCallback(async (): Promise<void> => {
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
      setError(err instanceof Error ? err.message : "Failed to fetch purchases");
    } finally {
      setIsLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    void fetchPurchases();
  }, [fetchPurchases]);

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">
              My Purchases
            </h1>
            <p className="text-text-secondary mt-1">
              Services you've hired from freelancers
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-16">
          <div className="animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 pb-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">
              My Purchases
            </h1>
            <p className="text-text-secondary mt-1">
              Services you've hired from freelancers
            </p>
          </div>
        </div>
        <EmptyState icon={ICON_PATHS.alertCircle} message={error} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-text-primary tracking-tight">
            My Purchases
          </h1>
          <p className="text-text-secondary mt-1">
            Services you've hired from freelancers
          </p>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={cn(
              "px-4 py-2 rounded-xl bg-background text-text-primary text-sm",
              "shadow-[inset_2px_2px_4px_#d1d5db,inset_-2px_-2px_4px_#ffffff]",
              "focus:outline-none"
            )}
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      {purchases.length === 0 ? (
        <EmptyState
          icon={ICON_PATHS.shoppingCart}
          message={
            statusFilter
              ? "No purchases match this filter"
              : "You haven't hired any services yet"
          }
          linkHref="/marketplace/services"
          linkText="Browse Services"
        />
      ) : (
        <div className="space-y-4">
          {purchases.map((order) => (
            <PurchaseRow key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
