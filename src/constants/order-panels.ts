import { STELLAR_NETWORK } from "@/config/wallet";
import type { PanelState } from "@/lib/orders/panel-state";

export type PanelViewer = "client" | "freelancer";

export type ActionCode =
  | "LOCK_PAYMENT"
  | "RETRY_FUNDING"
  | "CANCEL_ORDER"
  | "SUBMIT_DELIVERY"
  | "APPROVE_RELEASE"
  | "REQUEST_CHANGES"
  | "REQUEST_REFUND"
  | "OPEN_DISPUTE"
  | "CLAIM_PAYMENT"
  | "CANCEL_LATE"
  | "RESPOND_DISPUTE"
  | "MESSAGE"
  | "WITHDRAW"
  | "LEAVE_REVIEW"
  | "VIEW_RECEIPT"
  | "CLAIM_WALLET";

export interface PanelCtx {
  /** "$300.00 USDC" */
  amount: string;
  /** "$300", or "$300.50" when there are cents. For buttons. */
  shortAmount: string;
  /** What reaches the freelancer after fees. Null when the API does not say. */
  payout: string | null;
  counterpart: string;
  /** Null when the API does not count the rounds. */
  revisionsLeft: number | null;
  /** "round 1 of 2" */
  round: string | null;
  /** "Delivery #2", or "the delivery". */
  delivery: string;
  /** "4d 6h". Null without a deadline, or once it passed. */
  deadlineLabel: string | null;
  /** "Nov 28, 2026" */
  deadlineDate: string | null;
  /** When the dispute stops taking evidence. */
  evidenceDate: string | null;
  /** The viewer has to answer the dispute the other side opened. */
  mustRespond: boolean;
  fundingStalled: boolean;
  /** The payment contract exists, so only locking the payment in it is left. */
  contractCreated: boolean;
  hasDelivery: boolean;
  /** How the money ended: to the freelancer, as a dispute decided, or not known (old orders). */
  settlement: "paid" | "dispute" | "unknown";
  /** The order came from a job, which opens again if this hire falls through. */
  fromJob: boolean;
}

export interface PanelAction {
  code: ActionCode;
  label: (c: PanelCtx) => string;
  visible?: (c: PanelCtx) => boolean;
}

export interface PanelSpec {
  title: (c: PanelCtx) => string;
  body: (c: PanelCtx) => string;
  /** Replaces the body while the main action has no flow yet. */
  bodyWithoutPrimary?: (c: PanelCtx) => string;
  primary?: PanelAction;
  secondary?: PanelAction;
  /** Text links under the buttons. */
  tertiary?: PanelAction[];
  /** Under the main buttons, e.g. what pressing them involves. */
  note?: (c: PanelCtx) => string;
}

/** These are signed on-chain, so they need the user's own wallet. */
export const SIGNED_ACTIONS: ReadonlySet<ActionCode> = new Set<ActionCode>([
  "LOCK_PAYMENT",
  "RETRY_FUNDING",
  "SUBMIT_DELIVERY",
  "APPROVE_RELEASE",
  "REQUEST_REFUND",
  "OPEN_DISPUTE",
  "CLAIM_PAYMENT",
  "CANCEL_LATE",
]);

/** Replaces the main action for a user without their own wallet. Mainnet has no custodial wallets to claim. */
export const WALLET_ACTION_LABEL = STELLAR_NETWORK === "public" ? "Connect your wallet" : "Claim your wallet";

const action = (code: ActionCode, label: string, visible?: PanelAction["visible"]): PanelAction => ({
  code,
  label: () => label,
  visible,
});

const messageClient = action("MESSAGE", "Message client");
const messageFreelancer = action("MESSAGE", "Message freelancer");
const openDispute = action("OPEN_DISPUTE", "Open a dispute");
const leaveReview = action("LEAVE_REVIEW", "Leave a review");
const submitDelivery = action("SUBMIT_DELIVERY", "Submit delivery");

/** Optional sentences, joined with a space. */
const sentences = (...parts: (string | false | null)[]): string => parts.filter(Boolean).join(" ");

const inDispute: PanelSpec = {
  title: () => "Dispute open",
  body: (c) =>
    sentences(
      c.mustRespond && `${c.counterpart} opened a dispute. If you don't answer${c.deadlineLabel ? ` in ${c.deadlineLabel}` : ""}, you lose it.`,
      "An arbiter will decide using the order record.",
      c.evidenceDate && `Evidence closes on ${c.evidenceDate}.`
    ),
  primary: { code: "RESPOND_DISPUTE", label: (c) => (c.mustRespond ? "Respond" : "View the dispute") },
};

/** What each side reads and can do in every state of an order. */
export const ORDER_PANELS: Record<PanelState, Record<PanelViewer, PanelSpec>> = {
  AWAITING_PAYMENT: {
    client: {
      title: () => "Lock the payment",
      body: (c) => `Funds go into a contract on Stellar. ${c.counterpart} gets paid only when you approve or the review window ends.`,
      primary: { code: "LOCK_PAYMENT", label: (c) => `Pay ${c.amount}` },
      tertiary: [action("CANCEL_ORDER", "Cancel order")],
      note: () => "You'll confirm 2 steps in your wallet.",
    },
    freelancer: {
      title: () => "Waiting for the client to pay",
      body: () => "You'll be notified when the funds are locked. Don't start before that.",
      secondary: messageClient,
    },
  },
  SECURING_FUNDS: {
    client: {
      title: (c) => (c.contractCreated ? "Finish locking the payment" : "Creating the payment contract"),
      body: (c) =>
        c.contractCreated
          ? "The contract was created, but the payment wasn't locked yet."
          : c.fundingStalled
            ? "This is taking longer than usual. Try again, or cancel if you changed your mind."
            : "This can take a few seconds. If your wallet didn't ask you to sign, continue here.",
      primary: {
        code: "RETRY_FUNDING",
        label: (c) => (c.contractCreated ? "Retry step 2 of 2" : c.fundingStalled ? "Retry" : "Continue"),
      },
      tertiary: [action("CANCEL_ORDER", "Cancel and unlock", (c) => c.fundingStalled)],
    },
    freelancer: {
      title: () => "The client is locking the payment",
      body: () => "You can start once it is secured.",
      secondary: messageClient,
    },
  },
  IN_PROGRESS: {
    client: {
      title: (c) => `${c.counterpart} is working on it`,
      body: (c) => (c.deadlineDate ? `Delivery due ${c.deadlineDate}.` : "You'll be notified when there is a delivery to review."),
      secondary: messageFreelancer,
      tertiary: [action("REQUEST_REFUND", "Request a refund", (c) => !c.hasDelivery), openDispute],
    },
    freelancer: {
      title: () => "Submit the delivery",
      body: (c) =>
        sentences(
          c.deadlineDate && `Due ${c.deadlineDate}.`,
          "Include previews, the final package and check every criterion."
        ),
      primary: submitDelivery,
      secondary: messageClient,
    },
  },
  LATE: {
    client: {
      title: () => "The delivery is late",
      body: (c) =>
        c.hasDelivery
          ? "You can keep waiting or open a dispute."
          : "You can cancel and get a refund, or keep waiting.",
      primary: action("CANCEL_LATE", "Cancel and refund", (c) => !c.hasDelivery),
      secondary: messageFreelancer,
      tertiary: [openDispute],
    },
    freelancer: {
      title: () => "You're past the deadline",
      body: () => "The client can cancel and get a refund now. Deliver as soon as you can.",
      primary: submitDelivery,
      secondary: messageClient,
    },
  },
  IN_REVIEW: {
    client: {
      title: (c) => `Review ${c.delivery}`,
      body: (c) =>
        sentences(
          c.deadlineLabel && `${c.deadlineLabel} left.`,
          `If you do nothing, the payment is released to ${c.counterpart}.`,
          c.revisionsLeft === 0 && "No change rounds left — approve or open a dispute."
        ),
      primary: { code: "APPROVE_RELEASE", label: (c) => `Approve & release ${c.shortAmount}` },
      secondary: {
        code: "REQUEST_CHANGES",
        label: (c) => (c.revisionsLeft === null ? "Request changes" : `Request changes · ${c.revisionsLeft} left`),
        visible: (c) => c.revisionsLeft !== 0,
      },
      tertiary: [openDispute],
    },
    freelancer: {
      title: (c) => `${c.counterpart} is reviewing ${c.delivery}`,
      body: (c) =>
        `If they don't answer ${c.deadlineLabel ? `in ${c.deadlineLabel}` : "before the review ends"}, you can claim the payment.`,
      secondary: messageClient,
      tertiary: [openDispute],
    },
  },
  READY_TO_CLAIM: {
    client: {
      title: () => "The review window ended",
      body: (c) => `${c.counterpart} can now claim the payment. You can still approve it.`,
      primary: action("APPROVE_RELEASE", "Approve & release"),
      tertiary: [openDispute],
    },
    freelancer: {
      title: () => "Claim your payment",
      body: () => "One signature. OfferHub releases it to your wallet right away.",
      bodyWithoutPrimary: (c) =>
        `The review window ended without an answer. Claiming from here is coming soon. Until then, ${c.counterpart} can still approve the payment.`,
      primary: action("CLAIM_PAYMENT", "Claim payment"),
      secondary: messageClient,
      tertiary: [openDispute],
    },
  },
  CHANGES_REQUESTED: {
    client: {
      title: (c) => `Changes requested${c.round ? ` (${c.round})` : ""}`,
      body: (c) =>
        sentences(
          `${c.counterpart} is working on the changes.`,
          c.deadlineDate && `New delivery due ${c.deadlineDate}.`
        ),
      secondary: messageFreelancer,
      tertiary: [openDispute],
    },
    freelancer: {
      title: () => "Make the requested changes",
      body: (c) =>
        sentences(
          c.round && `${c.round[0].toUpperCase()}${c.round.slice(1)}.`,
          c.deadlineDate && `Due ${c.deadlineDate}.`,
          "See the flagged criteria in the delivery."
        ),
      primary: action("SUBMIT_DELIVERY", "Submit new delivery"),
      secondary: messageClient,
      tertiary: [openDispute],
    },
  },
  IN_DISPUTE: { client: inDispute, freelancer: inDispute },
  RELEASING: {
    client: {
      title: () => "Releasing the payment",
      body: (c) => `The network is confirming the payment to ${c.counterpart}. This takes a moment.`,
    },
    freelancer: {
      title: () => "Your payment is on its way",
      body: () => "The client approved it and the network is confirming it. This takes a moment.",
    },
  },
  REFUNDING: {
    client: {
      title: () => "Refund in progress",
      body: () => "The payment is going back to your wallet. This takes a moment.",
    },
    freelancer: {
      title: () => "Refund in progress",
      body: () => "The payment is going back to the client. Nothing to do.",
    },
  },
  COMPLETED: {
    client: {
      title: (c) => (c.settlement === "paid" ? "Payment released" : "Order closed"),
      body: (c) =>
        ({
          paid: `${c.amount} was released to ${c.counterpart}.`,
          dispute: "The dispute was resolved and the payment was settled.",
          unknown: "This order is closed. Nothing to do.",
        })[c.settlement],
      primary: leaveReview,
      tertiary: [action("VIEW_RECEIPT", "View receipt")],
    },
    freelancer: {
      title: (c) => (c.settlement === "paid" ? "You were paid" : "Order closed"),
      body: (c) =>
        ({
          paid: c.payout ? `${c.payout} was released to your wallet.` : "The payment was released to your wallet.",
          dispute: "The dispute was resolved and the payment was settled.",
          unknown: "This order is closed. Nothing to do.",
        })[c.settlement],
      primary: action("WITHDRAW", "Withdraw to bank"),
      secondary: leaveReview,
    },
  },
  REFUNDED: {
    client: {
      title: () => "Refunded",
      body: () => "The payment went back to your wallet, minus the contract fees.",
    },
    freelancer: {
      title: () => "This order was refunded",
      body: () => "The funds went back to the client. No payout applies.",
    },
  },
  CANCELLED: {
    client: { title: () => "Order cancelled", body: () => "Nothing was charged." },
    freelancer: { title: () => "Order cancelled", body: () => "It was cancelled before the work started." },
  },
  EXPIRED: {
    client: {
      title: () => "Order expired",
      body: (c) => sentences("The payment wasn't locked in time.", c.fromJob && "The job is open again."),
    },
    freelancer: {
      title: () => "Order expired",
      body: () => "The client didn't pay in time. You can apply to other jobs.",
    },
  },
};
