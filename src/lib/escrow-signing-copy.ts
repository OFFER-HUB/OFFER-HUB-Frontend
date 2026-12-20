/**
 * Pure copy data and mapping functions for the EscrowSigningModal.
 *
 * No JSX. No React imports. Safe to import from tests directly.
 */
import type { EscrowOperation, EscrowStepName } from "@/lib/api/escrow";
import type { EscrowSigningState, EscrowSigningError } from "@/hooks/useEscrowSigning";

/** Copy override shape accepted by the modal and passed to getStepInfo. */
export interface EscrowSigningCopyOverride {
  position?: string;
  confirmedMessage: string;
  actionTitle: string;
  actionExplanation: string;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StepDetail {
  position: string;
  confirmedMessage: string;
  actionTitle: string;
  actionExplanation: string;
}

// ─── Step / operation copy tables ─────────────────────────────────────────────

/**
 * Human framing for one on-chain step, keyed by (operation, step).
 * Used when a multi-step flow needs per-step messaging.
 */
export const STEP_INFO: Partial<
  Record<EscrowOperation, Partial<Record<EscrowStepName, StepDetail>>>
> = {
  release: {
    approve_milestone: {
      position: "Step 1 of 2 — Approve delivery",
      confirmedMessage:
        "Delivery approved. Click \u201cApprove & release\u201d again to send the payment \u2014 that\u2019s a second, separate signature.",
      actionTitle: "Approve Delivery (Milestone Review)",
      actionExplanation:
        "You are signing on-chain approval of the delivered work. This verifies milestone satisfaction before releasing payment.",
    },
    release: {
      position: "Step 2 of 2 — Release funds",
      confirmedMessage: "Funds released to the freelancer.",
      actionTitle: "Release Escrow Payment",
      actionExplanation:
        "You are authorizing the smart contract to transfer locked funds directly to the freelancer\u2019s wallet address.",
    },
    complete_milestone: {
      position: "Milestone completion",
      confirmedMessage: "Milestone marked as completed on-chain. Awaiting client review.",
      actionTitle: "Mark Milestone Completed",
      actionExplanation:
        "You are recording milestone completion on the Stellar smart contract so the client can inspect deliverables and release funds.",
    },
  },
  refund: {
    dispute: {
      position: "Step 1 of 1 \u2014 Request refund",
      confirmedMessage: "Refund request submitted on-chain.",
      actionTitle: "Request Escrow Refund",
      actionExplanation:
        "You are submitting an on-chain refund request to the escrow smart contract.",
    },
  },
  dispute: {
    dispute: {
      position: "Step 1 of 1 \u2014 Open dispute",
      confirmedMessage: "Dispute recorded on-chain.",
      actionTitle: "Open Escrow Dispute",
      actionExplanation:
        "You are recording an escrow dispute on the Stellar ledger. Funds will remain securely held until resolved.",
    },
  },
};

/** Fallback copy when no per-step entry exists for the given operation. */
export const OPERATION_FALLBACK_INFO: Record<EscrowOperation, StepDetail> = {
  create: {
    position: "Escrow initialization",
    confirmedMessage: "Escrow contract initialized on-chain. Ready for funding.",
    actionTitle: "Create Escrow Agreement",
    actionExplanation:
      "You are deploying a Soroban escrow contract on Stellar to safeguard payments for this order.",
  },
  fund: {
    position: "Escrow funding",
    confirmedMessage: "Funds are secured in smart escrow.",
    actionTitle: "Deposit Funds into Escrow",
    actionExplanation:
      "You are authorizing the deposit of order funds into the smart contract escrow. Funds are locked until work is approved.",
  },
  release: {
    position: "Escrow release",
    confirmedMessage: "Funds released to the freelancer.",
    actionTitle: "Release Escrow Funds",
    actionExplanation: "You are authorizing the release of escrowed payment.",
  },
  refund: {
    position: "Escrow refund",
    confirmedMessage: "Refund request submitted on-chain.",
    actionTitle: "Request Escrow Refund",
    actionExplanation: "You are submitting an on-chain refund request.",
  },
  dispute: {
    position: "Escrow dispute",
    confirmedMessage: "Dispute recorded on-chain.",
    actionTitle: "Open Escrow Dispute",
    actionExplanation: "You are opening a dispute on the Stellar blockchain.",
  },
};

// ─── Mapping functions ─────────────────────────────────────────────────────────

/**
 * Resolves the copy block for the current operation/step combination.
 * Returns the `copy` override verbatim when provided.
 */
export function getStepInfo(
  operation: EscrowOperation | undefined,
  step: EscrowStepName | null | undefined,
  copyOverride: EscrowSigningCopyOverride | undefined
): StepDetail | null {
  if (copyOverride) {
    return { position: copyOverride.position ?? "", ...copyOverride };
  }
  if (!operation) return null;
  if (step && STEP_INFO[operation]?.[step]) {
    return STEP_INFO[operation]![step]!;
  }
  return OPERATION_FALLBACK_INFO[operation] ?? null;
}

/** Text shown for named error codes with actionable next steps. */
export function errorCopy(error: EscrowSigningError): {
  title: string;
  message: string;
  actionHint: string;
} {
  switch (error.code) {
    case "USER_REJECTED":
      return {
        title: "Signing cancelled",
        message: "You cancelled the signing. Try again?",
        actionHint:
          "No funds were moved and no smart contract state was altered. Click Retry whenever you are ready to sign again.",
      };
    case "XDR_EXPIRED":
      return {
        title: "Transaction expired",
        message: "Transaction expired. Please try again.",
        actionHint:
          "Soroban transactions expire after 4 minutes for security reasons. Click Retry below to generate a fresh transaction for your wallet.",
      };
    case "INSUFFICIENT_BALANCE":
      return {
        title: "Not enough funds in your wallet",
        message: error.message,
        actionHint:
          "No funds were moved. Add the missing amount to the wallet you sign with, then click Retry.",
      };
    case "WRONG_SIGNER":
      return {
        title: "Not your turn yet",
        message: error.message,
        actionHint:
          "Please wait for the other party to complete their on-chain step before you can proceed with this signature.",
      };
    case "STALE_TRANSACTION":
      return {
        title: "Transaction outdated",
        message: error.message,
        actionHint:
          "This can happen if the same action was started twice \u2014 for example, if the page was reopened while a signature was still pending. Click Retry to fetch a fresh transaction and sign it.",
      };
    case "NO_WALLET_CONNECTED":
      return {
        title: "No wallet connected",
        message: error.message || "Your wallet was disconnected.",
        actionHint:
          "Please connect your Stellar wallet extension (such as Varial) and try again.",
      };
    case "WALLET_REQUIRED":
      return {
        title: "Connect your own wallet",
        message: error.message,
        actionHint:
          "On mainnet OfferHub never holds your keys. Connect Varial, Lobstr or xBull from your wallet settings, then try again.",
      };
    case "TRUSTLINE_REQUIRED":
      return {
        title: "Your wallet isn't ready for USDC",
        message: error.message,
        actionHint:
          "Activate your account with a little XLM if needed, then enable USDC below. Once it is enabled, click Retry.",
      };
    case "API_ERROR":
    default:
      return {
        title: "Signing failed",
        message: error.message,
        actionHint:
          "Please check your internet connection, ensure your wallet has enough XLM for the network fee (~0.00001 XLM), and try again.",
      };
  }
}

/** Modal header title for each signing state. */
export function stateTitle(
  state: EscrowSigningState,
  error: EscrowSigningError | null
): string {
  switch (state) {
    case "building":
      return "Preparing transaction";
    case "awaiting_signature":
      return "Check your wallet";
    case "submitting":
      return "Submitting to Stellar";
    case "confirmed":
      return "Transaction confirmed";
    case "error":
      return error ? errorCopy(error).title : "Signing failed";
    case "idle":
      return "Preparing transaction";
  }
}

// ─── Utility ──────────────────────────────────────────────────────────────────

/** Returns a shortened display form of a transaction hash, e.g. `a1b2c3d4…e5f6a7b8`. */
export function truncateHash(hash: string): string {
  if (hash.length <= 16) return hash;
  return `${hash.slice(0, 8)}\u2026${hash.slice(-8)}`;
}
