import type { Order } from "@/types/order.types";

export type SigningOperation =
  | "create"
  | "fund"
  | "complete"
  | "approve"
  | "release"
  | "claim"
  | "dispute"
  | "refund"
  | "payout"
  | "trustline";

export type SigningRole = "buyer" | "seller";

/** Which milestone a step of an order paid in milestones is signing. */
export interface SigningProgress {
  /** 1-based, in escrow order. */
  current: number;
  total: number;
}

/** What a step needs to do its work. */
export interface SigningCtx {
  token: string;
  orderId: string;
  callerRole: SigningRole;
  /** The order as the page had it, so a step knows whether it is paid in milestones. */
  order?: Order;
  /** Shows "Milestone N of M" while a step signs for one milestone of several. */
  onProgress: (progress: SigningProgress | null) => void;
  /** Asks the connected wallet to sign. Rejects if the user declines it or has closed the flow. */
  sign: (unsignedXdr: string) => Promise<string>;
}

export interface SigningStep<I> {
  operation: SigningOperation;
  /** Name of its transaction link when the flow has more than one. */
  linkLabel: string;
  run: (ctx: SigningCtx, input: I) => Promise<{ txHash?: string }>;
  /** True when the order shows that this step already happened, so it is skipped. */
  isDone?: (order: Order) => boolean;
}

export interface SigningFlow<I = void> {
  id: "lockPayment" | "markDelivered" | "approveAndRelease" | "claimPayment" | "openDispute" | "refund" | "payout" | "testnetFunds";
  title: string;
  /** Shown when every step is done. */
  doneText: string;
  /** Shown next to Retry when what the user wrote is kept. Only these flows keep it. */
  savedText?: string;
  steps: SigningStep<I>[];
}

export type SigningStatus = "idle" | "building" | "awaiting_signature" | "submitting" | "confirmed" | "error" | "done";

export interface SignedTx {
  label: string;
  hash: string;
}
