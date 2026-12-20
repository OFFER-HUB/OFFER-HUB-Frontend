"use client";

import { useEffect, useState } from "react";
import { getOrderById } from "@/lib/api/orders";
import type { Application } from "@/types/application.types";
import type { OfferStatus } from "@/types/client-offer.types";
import type { Order } from "@/types/order.types";

export interface HireOrder {
  application: Application;
  /** Null until it loads, or when it could not be loaded. */
  order: Order | null;
}

/**
 * The order of the last proposal the client chose: the one waiting for payment
 * while the job is `HIRING`, or the one that fell through once it is open
 * again. The API keeps `orderId` on the proposal in both cases.
 */
export function useHireOrder(
  status: OfferStatus,
  applications: Application[],
  token: string | null
): HireOrder | null {
  const candidates =
    status === "HIRING"
      ? applications.filter((app) => app.status === "CHOSEN")
      : status === "ACTIVE"
        ? applications.filter((app) => app.orderId)
        : [];
  const ids = candidates.flatMap((app) => app.orderId ?? []).join(",");
  const [loaded, setLoaded] = useState<{ ids: string; orders: Order[] }>({ ids: "", orders: [] });

  useEffect(() => {
    if (!token || !ids) return;
    let cancelled = false;

    async function load(authToken: string): Promise<void> {
      const results = await Promise.allSettled(ids.split(",").map((id) => getOrderById(authToken, id)));
      const orders = results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : []));
      if (!cancelled) setLoaded({ ids, orders });
    }

    void load(token);
    return () => {
      cancelled = true;
    };
  }, [ids, token]);

  const orders = loaded.ids === ids ? loaded.orders : [];
  const latest = orders.reduce<Order | null>(
    (last, order) => (last && last.createdAt >= order.createdAt ? last : order),
    null
  );
  const application = latest ? candidates.find((app) => app.orderId === latest.id) : candidates[0];
  return application ? { application, order: latest } : null;
}
