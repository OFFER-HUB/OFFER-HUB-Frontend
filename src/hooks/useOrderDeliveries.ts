"use client";

import { useCallback, useEffect, useState } from "react";
import { listOrderDeliveries } from "@/lib/api/deliveries";
import { useAuthStore } from "@/stores/auth-store";
import type { Delivery } from "@/types/delivery.types";
import type { Order } from "@/types/order.types";

export interface UseOrderDeliveriesResult {
  deliveries: Delivery[];
  /** Only the first time: later reads keep the list on screen. */
  isLoading: boolean;
  hasError: boolean;
  refetch: () => Promise<void>;
}

/** The deliveries of an order, read again when the order changes. */
export function useOrderDeliveries(order: Pick<Order, "id" | "status" | "updatedAt">): UseOrderDeliveriesResult {
  const token = useAuthStore((state) => state.token);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const { id, status, updatedAt } = order;

  const refetch = useCallback(async (): Promise<void> => {
    if (!token) return;
    try {
      setDeliveries(await listOrderDeliveries(token, id));
      setHasError(false);
    } catch (error) {
      console.error("Failed to load the deliveries:", error);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void refetch();
  }, [refetch, status, updatedAt]);

  return { deliveries, isLoading, hasError, refetch };
}
