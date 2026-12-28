import {
  prepareClaim,
  prepareDisputeStep,
  prepareEscrowCreate,
  prepareEscrowFund,
  prepareMilestoneReleaseStep,
  prepareRefundStep,
  prepareReleaseStep,
  submitEscrowXdr,
  type EscrowOperation,
  type EscrowStepName,
} from "@/lib/api/escrow";
import { markOrderCompleted, openDispute, type OpenDisputePayload } from "@/lib/api/orders";
import { preparePayoutTransfer, submitPayoutTransfer, type PreparePayoutTransferResult } from "@/lib/api/payout";
import { prepareUsdbTrustline, submitUsdbTrustline } from "@/lib/api/usdb-funding";
import { currentMilestone, orderMilestones } from "@/lib/orders/milestones";
import { SigningError } from "./errors";
import type { SigningCtx, SigningFlow } from "./types";

interface Prepared {
  unsignedXdr: string | null;
  expiresAt: number | null;
  step?: EscrowStepName | null;
  signer?: "buyer" | "seller" | null;
  milestoneRef?: string;
}

type Prepare = (token: string, orderId: string) => Promise<Prepared>;

/** More milestones than an order can have (OFFER-HUB-API#500 allows 5): a loop past this is the API repeating itself. */
const MAX_MILESTONES = 5;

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
): Promise<{ txHash?: string; milestoneRef?: string }> {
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
  const result = await submitEscrowXdr(ctx.token, ctx.orderId, signed, operation, crypto.randomUUID(), prepared.milestoneRef);
  return { txHash: result.transactionHash, milestoneRef: prepared.milestoneRef };
}

/**
 * A release step. On an order paid in milestones it is the release of the milestone being worked on,
 * through its own endpoint, and the modal says which one.
 */
function signReleaseStep(ctx: SigningCtx, expected: EscrowStepName): Promise<{ txHash?: string }> {
  const placed = ctx.order ? currentMilestone(ctx.order) : null;
  const milestoneRef = placed?.milestone.milestoneRef;
  if (!placed || !milestoneRef) return signEscrowStep(ctx, prepareReleaseStep, "release", expected);
  ctx.onProgress({ current: placed.position, total: placed.count });
  return signEscrowStep(ctx, (token, orderId) => prepareMilestoneReleaseStep(token, orderId, milestoneRef), "release", expected);
}

/**
 * A dispute or refund. On an order paid in milestones the API returns one signature per milestone
 * still holding funds: each is signed in turn, asking again until nothing is left.
 * An order paid in one release signs once, as before.
 */
async function signEveryMilestone(ctx: SigningCtx, prepare: Prepare, operation: EscrowOperation): Promise<{ txHash?: string }> {
  const milestones = ctx.order ? orderMilestones(ctx.order) : [];
  let last: { txHash?: string } = {};
  let previousRef: string | undefined;
  for (let round = 0; round < MAX_MILESTONES; round += 1) {
    const signed = await signEscrowStep(ctx, (token, orderId) =>
      prepare(token, orderId).then((prepared) => {
        if (prepared.milestoneRef) {
          // The same milestone again right after its signature landed: the API hasn't seen it yet
          if (prepared.unsignedXdr && prepared.milestoneRef === previousRef) {
            throw new SigningError("API_ERROR", "The last milestone isn't confirmed yet. Try again in a moment.");
          }
          const position = milestones.findIndex((m) => m.milestoneRef === prepared.milestoneRef) + 1;
          if (position > 0) ctx.onProgress({ current: position, total: milestones.length });
        }
        return prepared;
      }), operation);
    if (!signed.txHash) return last;
    last = signed;
    if (!signed.milestoneRef) return last;
    previousRef = signed.milestoneRef;
  }
  return last;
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
        const signed = await signReleaseStep(ctx, "complete_milestone");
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
      run: (ctx) => signReleaseStep(ctx, "approve_milestone"),
    },
    {
      operation: "release",
      linkLabel: "Release",
      run: (ctx) => signReleaseStep(ctx, "release"),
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
        const signed = await signEveryMilestone(ctx, prepareDisputeStep, "dispute");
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
      run: (ctx) => signEveryMilestone(ctx, prepareRefundStep, "refund"),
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
