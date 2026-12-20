import {
  prepareClaim,
  prepareDisputeStep,
  prepareEscrowCreate,
  prepareEscrowFund,
  prepareRefundStep,
  prepareReleaseStep,
  submitEscrowXdr,
  type EscrowOperation,
  type EscrowStepName,
} from "@/lib/api/escrow";
import { markOrderCompleted, openDispute, type OpenDisputePayload } from "@/lib/api/orders";
import { preparePayoutTransfer, submitPayoutTransfer, type PreparePayoutTransferResult } from "@/lib/api/payout";
import { prepareUsdbTrustline, submitUsdbTrustline } from "@/lib/api/usdb-funding";
import { SigningError } from "./errors";
import type { SigningCtx, SigningFlow } from "./types";

interface Prepared {
  unsignedXdr: string | null;
  expiresAt: number | null;
  step?: EscrowStepName | null;
  signer?: "buyer" | "seller" | null;
}

type Prepare = (token: string, orderId: string) => Promise<Prepared>;

/** The signatures of a release, in the order the contract needs them. */
const RELEASE_ORDER: EscrowStepName[] = ["complete_milestone", "approve_milestone", "release"];

function assertNotExpired(expiresAt: number | null): void {
  if (expiresAt !== null && Date.now() > expiresAt) {
    throw new SigningError("XDR_EXPIRED", "The request expired.");
  }
}

/**
 * Prepares, signs and submits one transaction. Always asks for a fresh one, so Retry fixes an expired request.
 * When the API says the step already happened there is nothing to sign, and it counts as done.
 */
async function signEscrowStep(
  ctx: SigningCtx,
  prepare: Prepare,
  operation: EscrowOperation,
  expected?: EscrowStepName
): Promise<{ txHash?: string }> {
  const prepared = await prepare(ctx.token, ctx.orderId);
  if (!prepared.unsignedXdr) return {};
  if (expected && prepared.step && RELEASE_ORDER.indexOf(prepared.step) > RELEASE_ORDER.indexOf(expected)) return {};
  // Stellar would refuse this signature with an error that looks like a broken wallet
  if (prepared.signer && prepared.signer !== ctx.callerRole) {
    throw new SigningError(
      "NOT_YOUR_TURN",
      `The ${prepared.signer === "seller" ? "freelancer" : "client"} has to sign their step first.`
    );
  }
  if (expected && prepared.step && prepared.step !== expected) {
    throw new SigningError("API_ERROR", "The step before this one isn't confirmed yet. Try again in a moment.");
  }
  assertNotExpired(prepared.expiresAt);
  const signed = await ctx.sign(prepared.unsignedXdr);
  // A new key per attempt: a retry must never reuse the one of a failed request
  const result = await submitEscrowXdr(ctx.token, ctx.orderId, signed, operation, crypto.randomUUID());
  return { txHash: result.transactionHash };
}

export const lockPayment: SigningFlow = {
  id: "lockPayment",
  title: "Lock payment",
  doneText: "Payment locked",
  steps: [
    {
      operation: "create",
      linkLabel: "Create",
      run: (ctx) => signEscrowStep(ctx, prepareEscrowCreate, "create"),
      isDone: (order) => Boolean(order.escrow?.trustlessContractId),
    },
    {
      operation: "fund",
      linkLabel: "Fund",
      run: (ctx) => signEscrowStep(ctx, prepareEscrowFund, "fund"),
      isDone: (order) => Boolean(order.escrow?.fundedAt),
    },
  ],
};

export const markDelivered: SigningFlow = {
  id: "markDelivered",
  title: "Mark as delivered",
  doneText: "Work marked as delivered",
  steps: [
    {
      operation: "complete",
      linkLabel: "Deliver",
      // If saving it fails after the signature, Retry only saves it
      run: async (ctx) => {
        const signed = await signEscrowStep(ctx, prepareReleaseStep, "release", "complete_milestone");
        await markOrderCompleted(ctx.token, ctx.orderId);
        return signed;
      },
    },
  ],
};

export const approveAndRelease: SigningFlow = {
  id: "approveAndRelease",
  title: "Approve & release",
  doneText: "Payment released",
  steps: [
    {
      operation: "approve",
      linkLabel: "Approve",
      run: (ctx) => signEscrowStep(ctx, prepareReleaseStep, "release", "approve_milestone"),
    },
    {
      operation: "release",
      linkLabel: "Release",
      run: (ctx) => signEscrowStep(ctx, prepareReleaseStep, "release", "release"),
    },
  ],
};

export const claimPayment: SigningFlow = {
  id: "claimPayment",
  title: "Claim payment",
  doneText: "Payment claimed",
  steps: [
    {
      operation: "claim",
      linkLabel: "Claim",
      run: (ctx) => signEscrowStep(ctx, prepareClaim, "timeout_claim"),
    },
  ],
};

export interface DisputeInput {
  reason: OpenDisputePayload["reason"];
  description: string;
}

export const openDisputeFlow: SigningFlow<DisputeInput> = {
  id: "openDispute",
  title: "Open a dispute",
  doneText: "Dispute opened",
  savedText: "Your dispute details are saved.",
  steps: [
    {
      operation: "dispute",
      linkLabel: "Dispute",
      // The dispute is recorded only after the contract holds the payment. If that fails, Retry only records it.
      run: async (ctx, input) => {
        const signed = await signEscrowStep(ctx, prepareDisputeStep, "dispute");
        await openDispute(ctx.token, {
          orderId: ctx.orderId,
          openedBy: ctx.callerRole === "buyer" ? "BUYER" : "SELLER",
          ...input,
        });
        return signed;
      },
    },
  ],
};

/** The API has no field for the reason yet, so it only stays in the form. */
export interface RefundInput {
  reason: string;
}

export const refund: SigningFlow<RefundInput> = {
  id: "refund",
  title: "Refund",
  doneText: "Refund requested",
  savedText: "Your reason is saved.",
  steps: [
    {
      operation: "refund",
      linkLabel: "Refund",
      run: (ctx) => signEscrowStep(ctx, prepareRefundStep, "refund"),
    },
  ],
};

export interface PayoutInput {
  /** The quote about to be signed. Each attempt can bring a new one. */
  onQuote: (quote: PreparePayoutTransferResult) => void;
}

export const payout: SigningFlow<PayoutInput> = {
  id: "payout",
  title: "Withdraw to bank",
  doneText: "Transfer sent. BlindPay is processing your payout.",
  steps: [
    {
      operation: "payout",
      linkLabel: "Transfer",
      run: async (ctx, { onQuote }) => {
        const quote = await preparePayoutTransfer(ctx.token, ctx.orderId);
        onQuote(quote);
        assertNotExpired(quote.expiresAt);
        const signed = await ctx.sign(quote.unsignedXdr);
        await submitPayoutTransfer(ctx.token, ctx.orderId, quote.quoteId, signed, crypto.randomUUID());
        return {};
      },
    },
  ],
};

/** Testnet only: BlindPay pays its test payouts in USDB, so the wallet has to accept it first. */
export const testnetFunds: SigningFlow = {
  id: "testnetFunds",
  title: "Testnet funds",
  doneText: "Your wallet can now hold testnet USDB.",
  steps: [
    {
      operation: "trustline",
      linkLabel: "Allow",
      run: async (ctx) => {
        const { unsignedXdr } = await prepareUsdbTrustline(ctx.token);
        await submitUsdbTrustline(ctx.token, await ctx.sign(unsignedXdr));
        return {};
      },
    },
  ],
};
