import type { DeadlineKind } from "@/lib/orders/next-step";
import type { OrderNextAction, OrderStatus } from "@/types/order.types";

export interface BannerContext {
  /** The other person. */
  name: string;
  /** "Delivery #2", or "the delivery" when its number is unknown. */
  delivery: string;
  /** "4d 6h" */
  left: string;
  /** "Nov 28, 2026" */
  date: string;
  /** "in 3 days" */
  relative: string;
  /** The order came from a job, which opens again if this hire falls through. */
  fromJob: boolean;
}

export interface BannerCopy {
  title: (c: BannerContext) => string;
  /** The sentence with the time left. Only shown when there is a deadline ahead. */
  timed?: (c: BannerContext) => string;
  body?: (c: BannerContext) => string;
  button?: string;
}

const due = (c: BannerContext): string => `Due ${c.date} · ${c.relative}.`;
const deliveryDue = (c: BannerContext): string => `Delivery due ${c.date} · ${c.relative}.`;
const theyHave = (c: BannerContext): string => `They have ${c.left}.`;
const timeLeft = (c: BannerContext): string => `${c.left} left.`;

/** The reader has to act. */
export const YOUR_TURN_COPY: Partial<Record<OrderNextAction, BannerCopy>> = {
  PAY: {
    title: () => "Your move: lock the payment",
    timed: (c) => `${c.left} left to pay.`,
    body: (c) => `If you don't, the order expires${c.fromJob ? " and the job reopens" : ""}.`,
    button: "Lock payment",
  },
  FINISH_FUNDING: {
    title: () => "Your move: finish locking the payment",
    timed: (c) => `${c.left} left to pay.`,
    body: () => "The contract still needs your signature. The work starts after that.",
    button: "Continue",
  },
  DELIVER: { title: () => "Your move: submit the delivery", timed: due, button: "Submit delivery" },
  REVIEW_DELIVERY: {
    title: (c) => `Your move: review ${c.delivery}`,
    timed: timeLeft,
    body: (c) => `If you do nothing, the payment is released to ${c.name} automatically.`,
    button: "Approve & release",
  },
  CLAIM_PAYMENT: {
    title: () => "Your move: claim your payment",
    body: () => "The review window ended without an answer.",
    button: "Claim payment",
  },
  REQUEST_LATE_REFUND: {
    title: () => "Your move: the delivery is late",
    body: (c) => `You can cancel and get a refund, or give ${c.name} more time.`,
    button: "Cancel and refund",
  },
  SUBMIT_REVISION: {
    title: () => "Your move: submit the changes",
    timed: due,
    body: (c) => `${c.name} asked for changes to your delivery.`,
    button: "Submit changes",
  },
  RESPOND_DISPUTE: {
    title: () => "Your move: answer the dispute",
    timed: timeLeft,
    body: () => "If you don't answer, you lose the dispute.",
    button: "Respond",
  },
  SIGN_PAYOUT: {
    title: () => "Your move: sign the withdrawal to your bank",
    body: () => "The payment was released. Sign the transfer to send it to your bank account.",
    button: "Go to the withdrawal",
  },
};

/** Somebody else has to act. */
export const WAITING_COPY: Partial<Record<OrderNextAction, BannerCopy>> = {
  PAY: {
    title: (c) => `${c.name} has to lock the payment`,
    timed: theyHave,
    body: () => "Start the work once the payment is locked. If they don't pay, the order expires.",
  },
  FINISH_FUNDING: {
    title: (c) => `${c.name} is locking the payment`,
    timed: theyHave,
    body: () => "Start the work once the payment is locked.",
  },
  DELIVER: { title: (c) => `${c.name} is working on it`, timed: deliveryDue },
  REVIEW_DELIVERY: {
    title: (c) => `${c.name} is reviewing ${c.delivery}`,
    timed: theyHave,
    body: () => "If they don't answer, the payment is released to you.",
  },
  CLAIM_PAYMENT: {
    title: (c) => `${c.name} can claim the payment`,
    body: () => "The review window ended without an answer.",
  },
  SUBMIT_REVISION: { title: (c) => `${c.name} is working on the changes`, timed: deliveryDue },
  RESPOND_DISPUTE: {
    title: (c) => `Waiting for ${c.name} to answer the dispute`,
    timed: theyHave,
    body: () => "If they don't answer, they lose the dispute.",
  },
  AWAIT_ARBITER: {
    title: () => "OfferHub is resolving this",
    body: () => "We'll tell you as soon as there is a decision.",
  },
};

/** Nobody has to act: the order is over, or the network is confirming a payment. */
export const STATUS_COPY: Partial<Record<OrderStatus, { title: string; body: string }>> = {
  RELEASE_REQUESTED: { title: "The payment is being released", body: "The network is confirming it. This takes a moment." },
  REFUND_REQUESTED: { title: "The refund is on its way", body: "The network is confirming it. This takes a moment." },
  RELEASED: { title: "Order completed", body: "The payment was released to the freelancer." },
  COMPLETED: { title: "Order completed", body: "The work is done and the payment was settled." },
  CLOSED: { title: "Order closed", body: "Nothing is left to do on this order." },
  REFUNDED: { title: "Order refunded", body: "The payment went back to the client, minus the contract fees." },
  CANCELLED: { title: "Order cancelled", body: "It ended before any payment was locked." },
  EXPIRED: { title: "Order expired", body: "The payment wasn't locked in time." },
};

export const DEADLINE_COPY: Record<DeadlineKind, { label: string; consequence: string }> = {
  payment: { label: "Payment due", consequence: "Unpaid orders expire" },
  delivery: { label: "Delivery due", consequence: "24h late lets the client cancel" },
  review: { label: "Review ends", consequence: "Silence releases the payment" },
  response: { label: "Response due", consequence: "No answer loses the dispute" },
};

export const COMING_SOON = "Coming soon";
