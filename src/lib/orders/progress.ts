import type { Order } from "@/types/order.types";
import { hasDelivery } from "./panel-state";

export type ProgressMarker = "securing" | "dispute" | "refunded" | "cancelled" | "expired";

export interface OrderProgress {
  /** Position in `ORDER_PROGRESS_STEPS`: the current step, or the last one reached. */
  index: number;
  marker: ProgressMarker | null;
  /** The round of changes the client asked for. Null outside of one, or when the API doesn't count them. */
  revision: { round: number; allowed: number } | null;
  /** The order ended here: paid, or stopped before. */
  isTerminal: boolean;
}

const AGREED = 0;
const IN_PROGRESS = 2;
const DELIVERED = 3;
const PAID = 5;

/** How far an order got, when its status alone doesn't say. */
function lastReached(order: Order): number {
  if (hasDelivery(order)) return DELIVERED;
  return order.escrow?.fundedAt ? IN_PROGRESS : AGREED;
}

function toRevision(order: Order): OrderProgress["revision"] {
  const round = order.revisionsUsed;
  const allowed = order.scope?.revisionsIncluded;
  return round && allowed ? { round, allowed } : null;
}

/**
 * Where an order is on the progress track. It only goes back when the client
 * asks for changes, and then the round shows why.
 */
export function resolveOrderProgress(order: Order): OrderProgress {
  const at = (index: number, rest: Partial<OrderProgress> = {}): OrderProgress => ({
    index,
    marker: null,
    revision: null,
    isTerminal: false,
    ...rest,
  });
  // Money only comes back once it was in the contract, even when an old order has no date for it
  const refunded = (): OrderProgress =>
    at(Math.max(lastReached(order), IN_PROGRESS), { marker: "refunded", isTerminal: true });

  switch (order.status) {
    case "ORDER_CREATED":
    case "FUNDS_RESERVED":
      return at(AGREED);
    case "ESCROW_CREATING":
    case "ESCROW_FUNDING":
      return at(AGREED, { marker: "securing" });
    case "ESCROW_FUNDED":
    case "IN_PROGRESS":
      // Older deliveries only set this flag and kept the status. A finished milestone is not the whole order
      return at(order.metadata?.completedBySeller === true ? DELIVERED : IN_PROGRESS);
    case "REVISION_REQUESTED":
      return at(IN_PROGRESS, { revision: toRevision(order) });
    case "DELIVERED":
    case "RELEASE_REQUESTED":
      return at(DELIVERED);
    case "DISPUTED":
      return at(lastReached(order), { marker: "dispute" });
    case "RELEASED":
    case "COMPLETED":
      return at(PAID, { isTerminal: true });
    case "CLOSED":
      return order.escrow?.status === "REFUNDED" ? refunded() : at(PAID, { isTerminal: true });
    case "REFUNDED":
      return refunded();
    case "CANCELLED":
      return at(lastReached(order), { marker: "cancelled", isTerminal: true });
    case "EXPIRED":
      return at(lastReached(order), { marker: "expired", isTerminal: true });
    default:
      // REFUND_REQUESTED, or a status newer than this app
      return at(lastReached(order));
  }
}
