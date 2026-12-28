/** Text of the signing modal: one entry per operation, and one per error. */
import type { SigningError } from "@/lib/signing/errors";
import type { SigningOperation, SigningProgress } from "@/lib/signing/types";

export interface SigningStepCopy {
  stepName: string;
  /** What the user is about to sign. */
  awaiting: string;
  submitting: string;
  confirmed: string;
}

const SENDING = "Sending to Stellar…";

export const SIGNING_COPY: Record<SigningOperation, SigningStepCopy> = {
  create: {
    stepName: "Create the payment contract",
    awaiting: "This creates the contract that will hold the payment. No money moves yet.",
    submitting: SENDING,
    confirmed: "Escrow created",
  },
  fund: {
    stepName: "Lock the payment in the contract",
    awaiting: "This sends the payment from your wallet to the contract.",
    submitting: SENDING,
    confirmed: "Escrow funded",
  },
  complete: {
    stepName: "Mark the work as delivered",
    awaiting: "This records on the contract that you delivered the work.",
    submitting: SENDING,
    confirmed: "Work marked as delivered",
  },
  approve: {
    stepName: "Approve the delivery",
    awaiting: "This records on the contract that you accept the work. No money moves yet.",
    submitting: SENDING,
    confirmed: "Delivery approved",
  },
  release: {
    stepName: "Release the payment",
    awaiting: "This sends the payment from the contract to the freelancer. It can't be undone.",
    submitting: SENDING,
    confirmed: "Payment released",
  },
  claim: {
    stepName: "Claim the payment",
    awaiting: "The review time ended without an answer. This asks the contract to pay you.",
    submitting: SENDING,
    confirmed: "Payment claimed",
  },
  dispute: {
    stepName: "Open the dispute",
    awaiting: "This holds the payment in the contract until the dispute is resolved.",
    submitting: SENDING,
    confirmed: "Dispute opened",
  },
  refund: {
    stepName: "Refund the payment",
    awaiting: "This asks the contract to send the payment back to you.",
    submitting: SENDING,
    confirmed: "Refund requested",
  },
  payout: {
    stepName: "Sign the bank transfer",
    awaiting: "This sends USDC from your wallet to BlindPay, which pays your bank account.",
    submitting: SENDING,
    confirmed: "Transfer sent",
  },
  trustline: {
    stepName: "Allow the test currency",
    awaiting: "This lets your wallet hold USDB, the test currency of BlindPay.",
    submitting: SENDING,
    confirmed: "Test currency allowed",
  },
};

const UNKNOWN_STEP: SigningStepCopy = {
  stepName: "Sign the transaction",
  awaiting: "",
  submitting: SENDING,
  confirmed: "Transaction sent",
};

/** An operation without copy is a bug: it never borrows the text of another one. */
/** "Milestone 2 of 3": which milestone of an order paid in milestones is being signed. */
export const milestoneProgress = ({ current, total }: SigningProgress): string => `Milestone ${current} of ${total}`;

export function getStepInfo(operation: SigningOperation): SigningStepCopy {
  const copy = SIGNING_COPY[operation];
  if (copy) return copy;
  const message = `No signing copy for "${operation}"`;
  if (process.env.NODE_ENV !== "production") throw new Error(message);
  console.error(message);
  return UNKNOWN_STEP;
}

export function errorCopy(error: Pick<SigningError, "code" | "message">): { title: string; message: string } {
  switch (error.code) {
    case "USER_REJECTED":
      return { title: "You rejected the request in your wallet", message: "Nothing was signed and no money moved." };
    case "XDR_EXPIRED":
      return { title: "The request expired", message: "Retry makes a new one." };
    case "STALE_TRANSACTION":
      return { title: "The request is out of date", message: "A newer one replaced it. Retry makes a new one." };
    case "INSUFFICIENT_BALANCE":
      return { title: "Not enough money in your wallet", message: error.message };
    case "NOT_YOUR_TURN":
      return { title: "Not your turn yet", message: error.message };
    case "WRONG_SIGNER":
      return { title: "This is a different wallet", message: error.message };
    case "NO_WALLET_CONNECTED":
      return { title: "No wallet connected", message: "Connect your wallet and try again." };
    case "WALLET_REQUIRED":
    case "OWN_WALLET_REQUIRED":
      return { title: "Connect your own wallet", message: error.message };
    case "TRUSTLINE_REQUIRED":
      return { title: "Your wallet isn't ready for USDC", message: error.message };
    case "API_ERROR":
      return { title: "It didn't go through", message: error.message };
  }
}
