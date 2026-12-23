"use client";

import { useState } from "react";
import { ORDER_MILESTONES_COPY as COPY } from "@/constants/order-milestones-copy";
import { formatDate } from "@/lib/date-formatters";
import { currentMilestone } from "@/lib/orders/milestones";
import type { Order } from "@/types/order.types";

export interface UseMilestoneHandOverResult {
  /** "Milestone released: Wireframes. Next: Final designs, due Dec 17, 2026." */
  message: string | null;
  dismiss: () => void;
}

interface Seen {
  orderId: string;
  milestoneId: string | null;
}

/**
 * Says so when the order moves on to its next milestone while the page is
 * open: the live update (`order.milestone_released`, OFFER-HUB-API#675) or the
 * next read brings the order back with another current milestone.
 */
export function useMilestoneHandOver(order: Order | null): UseMilestoneHandOverResult {
  const [message, setMessage] = useState<string | null>(null);
  const [seen, setSeen] = useState<Seen | null>(null);
  const current = order ? currentMilestone(order) : null;
  const currentId = current?.milestone.id ?? null;

  // Worked out while rendering, from the milestone the last read had
  if (order && (seen?.orderId !== order.id || seen.milestoneId !== currentId)) {
    setSeen({ orderId: order.id, milestoneId: currentId });
    const released = seen?.orderId === order.id ? order.milestones?.find((m) => m.id === seen.milestoneId) : undefined;
    if (released?.status === "RELEASED" && current) {
      const due = current.milestone.dueAt ? formatDate(current.milestone.dueAt) : null;
      setMessage(COPY.handOver(released.title, current.milestone.title, due));
    }
  }

  return { message, dismiss: () => setMessage(null) };
}
