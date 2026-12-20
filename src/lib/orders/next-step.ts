import { TERMINAL_ORDER_STATUSES, type Order, type OrderNextAction, type OrderNextActor } from "@/types/order.types";

export type ViewerRole = "buyer" | "seller";
export type DeadlineKind = "payment" | "delivery" | "review" | "response";

export interface NextStep {
  /** your-turn and danger: the viewer acts. waiting: somebody else does. info: the order is over. */
  banner: "your-turn" | "waiting" | "danger" | "info";
  actionCode: OrderNextAction;
  deadlineAt: string | null;
  deadlineKind: DeadlineKind | null;
}

const DEADLINE_KIND: Partial<Record<OrderNextAction, DeadlineKind>> = {
  PAY: "payment",
  FINISH_FUNDING: "payment",
  DELIVER: "delivery",
  REQUEST_LATE_REFUND: "delivery",
  SUBMIT_REVISION: "delivery",
  REVIEW_DELIVERY: "review",
  RESPOND_DISPUTE: "response",
};

/** What the API would answer, for versions that send no `nextActor`. Same rules as its `next-action.ts`. */
function deriveFromStatus(order: Order): [OrderNextActor, OrderNextAction] {
  switch (order.status) {
    case "ORDER_CREATED":
    case "FUNDS_RESERVED":
      return ["BUYER", "PAY"];
    case "ESCROW_CREATING":
    case "ESCROW_FUNDING":
      return ["BUYER", "FINISH_FUNDING"];
    case "ESCROW_FUNDED":
    case "IN_PROGRESS":
      return order.metadata?.completedBySeller === true ? ["BUYER", "REVIEW_DELIVERY"] : ["SELLER", "DELIVER"];
    case "DELIVERED":
      return order.claimable ? ["SELLER", "CLAIM_PAYMENT"] : ["BUYER", "REVIEW_DELIVERY"];
    case "REVISION_REQUESTED":
      return ["SELLER", "SUBMIT_REVISION"];
    case "DISPUTED": {
      const { dispute } = order;
      if (!dispute || dispute.status === "RESOLVED" || dispute.respondentFirstActivityAt) {
        return ["NONE", "AWAIT_ARBITER"];
      }
      return [dispute.openedBy === "BUYER" ? "SELLER" : "BUYER", "RESPOND_DISPUTE"];
    }
    default:
      return ["NONE", "NONE"];
  }
}

function deadlineOf(order: Order, kind: DeadlineKind | null, action: OrderNextAction): string | null {
  switch (kind) {
    case "payment":
      return order.paymentDueAt ?? null;
    case "delivery":
      return (action === "SUBMIT_REVISION" ? order.revisionDueAt : order.deliveryDueAt) ?? null;
    case "review":
      return order.reviewEndsAt ?? null;
    case "response":
      return order.dispute?.responseDueAt ?? null;
    default:
      return null;
  }
}

/** Whose move it is on an order, seen by one side. `null` is somebody who is not part of it, such as an admin. */
export function resolveNextStep(order: Order, viewer: ViewerRole | null): NextStep {
  const [actor, action]: [OrderNextActor, OrderNextAction] =
    order.nextActor && order.nextAction ? [order.nextActor, order.nextAction] : deriveFromStatus(order);

  const isViewer = (viewer === "buyer" && actor === "BUYER") || (viewer === "seller" && actor === "SELLER");
  // The client may cancel a late delivery, but the freelancer can still deliver
  const isLateSeller = action === "REQUEST_LATE_REFUND" && viewer === "seller";
  const actionCode = isLateSeller ? "DELIVER" : action;

  const deadlineKind = DEADLINE_KIND[actionCode] ?? null;
  const deadlineAt = order.nextActionDueAt ?? deadlineOf(order, deadlineKind, actionCode);

  let banner: NextStep["banner"];
  if (isLateSeller || (isViewer && action === "RESPOND_DISPUTE")) banner = "danger";
  else if (isViewer) banner = "your-turn";
  // A finished order can still wait for the freelancer's payout. That is not the client's business
  else if (TERMINAL_ORDER_STATUSES.has(order.status) || order.status === "RELEASED") banner = "info";
  else banner = "waiting";

  return { banner, actionCode: banner === "info" ? "NONE" : actionCode, deadlineAt, deadlineKind };
}
