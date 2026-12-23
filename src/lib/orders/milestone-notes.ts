import { ORDER_MILESTONES_COPY as COPY } from "@/constants/order-milestones-copy";
import { formatUsdc } from "@/lib/money";
import { currentMilestone, milestoneName, unreleasedMilestones } from "@/lib/orders/milestones";
import type { Order, OrderNextAction } from "@/types/order.types";

/** "Now: Milestone 2 of 3: Final designs", or null for an order paid in one release or with every milestone paid. */
export function currentMilestoneLine(order: Order): string | null {
  const current = currentMilestone(order);
  return current ? COPY.current(milestoneName(current)) : null;
}

/**
 * What an action covers on an order paid in milestones: the claim and the
 * release pay the current milestone only, a late refund returns every
 * milestone not paid yet, with one signature each. Null otherwise.
 */
export function milestoneActionNote(order: Order, action: OrderNextAction, isSeller: boolean): string | null {
  const current = currentMilestone(order);
  if (!current) return null;
  const { milestone } = current;
  if (action === "CLAIM_PAYMENT" && isSeller) {
    return COPY.claim(milestone.title, formatUsdc(milestone.feeBreakdown?.netReceived ?? milestone.amount));
  }
  if (action === "REVIEW_DELIVERY" && !isSeller) return COPY.release(milestone.title);
  if (action === "REQUEST_LATE_REFUND" && !isSeller) {
    const left = unreleasedMilestones(order);
    const cents = left.reduce((sum, m) => sum + Math.round(Number(m.amount) * 100), 0);
    return COPY.lateRefund(left.length, formatUsdc((cents / 100).toFixed(2)));
  }
  return null;
}
