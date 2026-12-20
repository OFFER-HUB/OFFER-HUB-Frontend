"use client";

import { useEffect, useState } from "react";
import { getOrderById } from "@/lib/api/orders";
import { getOrderReview } from "@/lib/api/reviews";
import type { Application } from "@/types/application.types";
import { COMPLETED_ORDER_STATUSES } from "@/types/order.types";

/** The order of the hired proposal, once it is completed and the client hasn't reviewed it. Null otherwise. */
export function useOrderToReview(applications: Application[], token: string | null): string | null {
  const hiredOrderId =
    applications.find((app) => app.status === "HIRED" || app.status === "ACCEPTED")?.orderId ?? null;
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !hiredOrderId) return;
    let cancelled = false;

    async function check(authToken: string, orderId: string): Promise<void> {
      try {
        const order = await getOrderById(authToken, orderId);
        if (!COMPLETED_ORDER_STATUSES.has(order.status)) return;
        const review = await getOrderReview(authToken, orderId);
        if (!cancelled && !review) setPendingId(orderId);
      } catch (error) {
        // The link is a shortcut; the order page still offers the review
        console.error("Failed to check the order review:", error);
      }
    }

    void check(token, hiredOrderId);
    return () => {
      cancelled = true;
    };
  }, [hiredOrderId, token]);

  return pendingId !== null && pendingId === hiredOrderId ? pendingId : null;
}
