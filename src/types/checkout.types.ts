/** What stops the client from paying an order right now (H-06). Custodial accounts are handled by the order panel itself. */
export type CheckoutIssue =
  | "WALLET_NOT_CONNECTED"
  | "WRONG_WALLET"
  | "ACCOUNT_NOT_ACTIVATED"
  | "NO_USDC_TRUSTLINE"
  | "INSUFFICIENT_USDC";

export interface CheckoutReadiness {
  /**
   * `checking` until the balances of the account's wallet are known. `unverified` when Stellar RPC
   * couldn't be read: paying is still allowed, the network refuses a payment the wallet can't cover.
   */
  status: "checking" | "ready" | "blocked" | "unverified";
  issues: CheckoutIssue[];
  /** USDC the account's wallet holds, as Stellar reports it. Null while checking. */
  usdcBalance: string | null;
}
