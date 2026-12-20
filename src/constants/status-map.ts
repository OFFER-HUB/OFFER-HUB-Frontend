import type { DeliveryStatus } from "@/types/delivery.types";
import type { ApplicationStatus } from "@/types/application.types";
import type { OfferStatus } from "@/types/client-offer.types";
import type { Order, OrderStatus } from "@/types/order.types";
import type { ServiceRequestStatus } from "@/types/service.types";

/**
 * The only source of status labels, tones and helper lines.
 * Spec: docs/ui-states.md. Change both in the same pull request.
 */
export type Tone = "neutral" | "warning" | "info" | "primary" | "danger" | "success";
export type StatusKind = "order" | "job" | "proposal" | "request" | "delivery";
export type StatusRole = "client" | "freelancer";

export interface StatusEntry {
  label: string;
  tone: Tone;
  helper: Record<StatusRole, string>;
}

/** Order statuses plus the two the UI derives from the `late` and `claimable` flags. */
export type OrderDisplayStatus = OrderStatus | "LATE" | "READY_TO_CLAIM";

function entry(label: string, tone: Tone, client: string, freelancer: string): StatusEntry {
  return { label, tone, helper: { client, freelancer } };
}

const AWAITING_PAYMENT = entry(
  "Awaiting payment",
  "warning",
  "Pay within 72 hours to start the order.",
  "Waiting for the client to pay. Start working once the payment is locked."
);
const SECURING_FUNDS = entry(
  "Securing funds",
  "info",
  "Sign in your wallet to finish locking the payment.",
  "The client is locking the payment. Start working once it is done."
);
const IN_PROGRESS = entry(
  "In progress",
  "primary",
  "The freelancer is working. You will review the delivery next.",
  "Deliver the work before the due date."
);
const RELEASING = entry(
  "Releasing",
  "info",
  "The payment is on its way to the freelancer. Nothing to do.",
  "The payment is on its way to you. Nothing to do."
);

export const ORDER_STATUS: Record<OrderDisplayStatus, StatusEntry> = {
  ORDER_CREATED: AWAITING_PAYMENT,
  FUNDS_RESERVED: AWAITING_PAYMENT,
  ESCROW_CREATING: SECURING_FUNDS,
  ESCROW_FUNDING: SECURING_FUNDS,
  IN_PROGRESS,
  ESCROW_FUNDED: IN_PROGRESS,
  LATE: entry(
    "Late",
    "danger",
    "The delivery is late. Message the freelancer to agree on the next step.",
    "The due date has passed. Deliver now or message the client."
  ),
  DELIVERED: entry(
    "In review",
    "warning",
    "Review the delivery before the review time ends.",
    "Waiting for the client to review your delivery."
  ),
  READY_TO_CLAIM: entry(
    "Ready to claim",
    "success",
    "The review time is over. The freelancer can claim the payment.",
    "The review time is over. Claim your payment."
  ),
  REVISION_REQUESTED: entry(
    "Changes requested",
    "info",
    "Waiting for the freelancer to send a new delivery.",
    "Read the changes the client asked for and deliver again."
  ),
  RELEASE_REQUESTED: RELEASING,
  RELEASED: RELEASING,
  REFUND_REQUESTED: entry(
    "Refunding",
    "info",
    "The refund is on its way to your wallet. Nothing to do.",
    "The payment is going back to the client. Nothing to do."
  ),
  DISPUTED: entry(
    "In dispute",
    "danger",
    "Add your evidence. An arbiter will decide using the order record.",
    "Add your evidence. An arbiter will decide using the order record."
  ),
  COMPLETED: entry(
    "Completed",
    "success",
    "The freelancer was paid. Leave a review.",
    "You were paid. Leave a review."
  ),
  REFUNDED: entry(
    "Refunded",
    "neutral",
    "The payment went back to your wallet.",
    "The payment went back to the client."
  ),
  CANCELLED: entry(
    "Cancelled",
    "neutral",
    "Cancelled before payment. You were not charged.",
    "Cancelled before payment. Do not start any work."
  ),
  EXPIRED: entry(
    "Expired",
    "neutral",
    "The time to pay ran out. You were not charged.",
    "The client did not pay in time. Do not start any work."
  ),
  CLOSED: entry(
    "Closed",
    "neutral",
    "This order is closed. Nothing to do.",
    "This order is closed. Nothing to do."
  ),
};

const FILLED = entry(
  "Filled",
  "success",
  "You hired a freelancer. Follow the work in your orders.",
  "Someone was hired. Look for another open job."
);

export const JOB_STATUS: Record<OfferStatus, StatusEntry> = {
  PENDING: entry(
    "Draft",
    "neutral",
    "Publish the job to receive proposals.",
    "This job is not published yet."
  ),
  ACTIVE: entry(
    "Open",
    "primary",
    "Read the proposals and choose a freelancer.",
    "Send your proposal before the deadline."
  ),
  HIRING: entry(
    "Hiring",
    "warning",
    "You chose a freelancer. Pay the order to confirm the hire.",
    "The client chose a freelancer. This job takes no new proposals for now."
  ),
  FILLED,
  COMPLETED: FILLED,
  CLOSED: entry(
    "Closed",
    "neutral",
    "This job takes no more proposals.",
    "The client closed this job. Look for another open job."
  ),
  EXPIRED: entry(
    "Expired",
    "neutral",
    "The deadline passed with no hire. Post the job again if you still need it.",
    "The deadline passed. Look for another open job."
  ),
};

const HIRED = entry(
  "Hired",
  "success",
  "You hired this freelancer. Follow the work in your orders.",
  "You were hired. Open the order to start."
);

export const PROPOSAL_STATUS: Record<ApplicationStatus, StatusEntry> = {
  PENDING: entry(
    "Sent",
    "neutral",
    "Read the proposal, then shortlist, choose or decline it.",
    "Waiting for the client to answer."
  ),
  SHORTLISTED: entry(
    "Shortlisted",
    "info",
    "On your shortlist. Choose this freelancer or keep comparing.",
    "You are on the client's shortlist. Waiting for their decision."
  ),
  CHOSEN: entry(
    "Chosen",
    "warning",
    "Waiting for your payment. Pay within 72 hours to confirm the hire.",
    "The client chose you. Waiting for them to lock the payment."
  ),
  ON_HOLD: entry(
    "On hold",
    "warning",
    "On hold while you pay the freelancer you chose. It comes back if that hire falls through.",
    "On hold — the client chose another proposal and is paying. If they don't pay within 72 hours, your proposal becomes active again."
  ),
  HIRED,
  ACCEPTED: HIRED,
  REJECTED: entry(
    "Declined",
    "neutral",
    "You declined this proposal, or hired someone else.",
    "The client went with another option. Look for another open job."
  ),
  WITHDRAWN: entry(
    "Withdrawn",
    "neutral",
    "The freelancer withdrew this proposal.",
    "You withdrew this proposal."
  ),
};

export const REQUEST_STATUS: Record<ServiceRequestStatus, StatusEntry> = {
  REQUESTED: entry(
    "Requested",
    "neutral",
    "Waiting for the freelancer to answer, up to 48 hours.",
    "Accept or decline within 48 hours."
  ),
  ACCEPTED: entry(
    "Accepted",
    "success",
    "The freelancer accepted. Pay the order to start the work.",
    "You accepted. The work starts when the client pays."
  ),
  DECLINED: entry(
    "Declined",
    "neutral",
    "The freelancer declined. Look for another service.",
    "You declined this request."
  ),
  CANCELLED: entry(
    "Cancelled",
    "neutral",
    "You cancelled this request.",
    "The client cancelled this request."
  ),
  EXPIRED: entry(
    "Expired",
    "neutral",
    "The freelancer did not answer in time. Send a new request or look for another service.",
    "The time to answer ran out."
  ),
};

/** What a status this build does not know looks like. The raw value never reaches the screen. */
export const UNKNOWN_STATUS: StatusEntry = entry("Updating…", "neutral", "", "");

export const DELIVERY_STATUS: Record<DeliveryStatus, StatusEntry> = {
  SUBMITTED: entry(
    "Awaiting review",
    "warning",
    "Review this delivery before the review time ends.",
    "Waiting for the client to review this delivery."
  ),
  CHANGES_REQUESTED: entry(
    "Changes requested",
    "info",
    "You asked for changes. They come in the next delivery.",
    "Read the changes the client asked for and deliver again."
  ),
  APPROVED: entry("Approved", "success", "You approved this delivery.", "The client approved this delivery."),
  AUTO_APPROVED: entry(
    "Claimed after review window",
    "success",
    "The review time ended without an answer, so the freelancer claimed the payment.",
    "The review time ended without an answer and you claimed the payment."
  ),
  DISPUTED: entry(
    "In dispute",
    "danger",
    "This delivery is part of an open dispute.",
    "This delivery is part of an open dispute."
  ),
};

const STATUS_MAPS: Record<StatusKind, Readonly<Record<string, StatusEntry>>> = {
  order: ORDER_STATUS,
  job: JOB_STATUS,
  proposal: PROPOSAL_STATUS,
  request: REQUEST_STATUS,
  delivery: DELIVERY_STATUS,
};

const warned = new Set<string>();

export function getStatusEntry(kind: StatusKind, status: string): StatusEntry {
  const map = STATUS_MAPS[kind];
  const key = status.toUpperCase();
  if (Object.hasOwn(map, key)) return map[key];

  const id = `${kind}:${key}`;
  if (!warned.has(id)) {
    warned.add(id);
    console.warn(`Unknown ${kind} status "${status}". Add it to src/constants/status-map.ts.`);
  }
  return UNKNOWN_STATUS;
}

export function getStatusHelper(kind: StatusKind, status: string, role: StatusRole): string {
  return getStatusEntry(kind, status).helper[role];
}

/**
 * The status to show for an order. The flags only count in the status they
 * belong to: a late order that ends up in dispute reads "In dispute".
 */
export function toDisplayStatus(
  order: Pick<Order, "status" | "late" | "claimable">
): OrderDisplayStatus {
  if (order.late && (order.status === "IN_PROGRESS" || order.status === "ESCROW_FUNDED")) {
    return "LATE";
  }
  if (order.claimable && order.status === "DELIVERED") return "READY_TO_CLAIM";
  return order.status;
}
