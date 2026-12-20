import { toDisplayStatus } from "@/constants/status-map";
import type { Order } from "@/types/order.types";

export type PanelState =
  | "AWAITING_PAYMENT"
  | "SECURING_FUNDS"
  | "IN_PROGRESS"
  | "LATE"
  | "IN_REVIEW"
  | "READY_TO_CLAIM"
  | "CHANGES_REQUESTED"
  | "IN_DISPUTE"
  | "RELEASING"
  | "REFUNDING"
  | "COMPLETED"
  | "REFUNDED"
  | "CANCELLED"
  | "EXPIRED";

const STALLED_AFTER_MS = 15 * 60_000;

/** Which action panel an order shows. Null for a status this version does not know. */
export function toPanelState(order: Order): PanelState | null {
  switch (toDisplayStatus(order)) {
    case "ORDER_CREATED":
    case "FUNDS_RESERVED":
      return "AWAITING_PAYMENT";
    case "ESCROW_CREATING":
    case "ESCROW_FUNDING":
      return "SECURING_FUNDS";
    case "ESCROW_FUNDED":
    case "IN_PROGRESS":
    case "LATE":
      // Older deliveries only set this flag and kept the status
      if (order.metadata?.completedBySeller === true) return "IN_REVIEW";
      return order.late ? "LATE" : "IN_PROGRESS";
    case "DELIVERED":
      return "IN_REVIEW";
    case "READY_TO_CLAIM":
      return "READY_TO_CLAIM";
    case "REVISION_REQUESTED":
      return "CHANGES_REQUESTED";
    case "DISPUTED":
      return "IN_DISPUTE";
    case "RELEASE_REQUESTED":
      return "RELEASING";
    case "REFUND_REQUESTED":
      return "REFUNDING";
    case "RELEASED":
    case "COMPLETED":
      return "COMPLETED";
    case "CLOSED":
      return order.escrow?.status === "REFUNDED" ? "REFUNDED" : "COMPLETED";
    case "REFUNDED":
      return "REFUNDED";
    case "CANCELLED":
      return "CANCELLED";
    case "EXPIRED":
      return "EXPIRED";
    default:
      return null;
  }
}

/** The contract exists but the payment never arrived. The API flags it; older versions don't, so count the time. */
export function isFundingStalled(order: Order, now: Date = new Date()): boolean {
  if (order.status !== "ESCROW_FUNDING") return false;
  return order.fundingStalled ?? now.getTime() - Date.parse(order.updatedAt) > STALLED_AFTER_MS;
}

/** Work was handed in at least once, so money only goes back through a dispute. */
export function hasDelivery(order: Order): boolean {
  return (
    order.status === "DELIVERED" ||
    order.status === "REVISION_REQUESTED" ||
    // Any delivery starts a review; a dispute keeps the date
    Boolean(order.reviewEndsAt) ||
    Boolean(order.deliveredAt) ||
    order.metadata?.completedBySeller === true ||
    (order.revisionsUsed ?? 0) > 0 ||
    (order.milestones?.some((m) => m.status !== "OPEN") ?? false)
  );
}
