import { isWalletNotReadyCode, type WalletNotReadyCode } from "@/lib/wallet-readiness";

export type SigningErrorCode =
  | "USER_REJECTED"
  | "XDR_EXPIRED"
  | "NO_WALLET_CONNECTED"
  | "NOT_YOUR_TURN"
  | "WRONG_SIGNER"
  | "STALE_TRANSACTION"
  | "INSUFFICIENT_BALANCE"
  /** The account has no wallet of its own, so the flow doesn't start. */
  | "OWN_WALLET_REQUIRED"
  | WalletNotReadyCode
  | "API_ERROR";

export class SigningError extends Error {
  readonly code: SigningErrorCode;

  constructor(code: SigningErrorCode, message: string) {
    super(message);
    this.name = "SigningError";
    this.code = code;
  }
}

/** Turns any failure into an error the signing modal can explain. */
export function toSigningError(cause: unknown): SigningError {
  if (cause instanceof SigningError) return cause;
  const message =
    cause && typeof cause === "object" && "message" in cause && typeof cause.message === "string"
      ? cause.message
      : "The request failed. Please try again.";
  const apiCode = cause && typeof cause === "object" && "code" in cause ? cause.code : undefined;

  // The signed transaction was replaced by a newer one for the same step
  if (apiCode === "STELLAR_NETWORK_ERROR") return new SigningError("STALE_TRANSACTION", message);
  if (apiCode === "PAYOUT_INSUFFICIENT_BALANCE") return new SigningError("INSUFFICIENT_BALANCE", message);
  // Stellar refuses a transaction that is too old or out of sequence. A new one fixes both.
  if (apiCode === "PAYOUT_TRANSFER_REJECTED" || /tx_too_late|tx_bad_seq/.test(message)) {
    return new SigningError("XDR_EXPIRED", message);
  }
  // The wallet can't hold USDC yet; the modal shows how to get it ready (API #342)
  if (isWalletNotReadyCode(apiCode)) return new SigningError(apiCode, message);
  return new SigningError("API_ERROR", message);
}
