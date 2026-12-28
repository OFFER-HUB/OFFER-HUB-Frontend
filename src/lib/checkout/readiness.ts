import type { CheckoutIssue, CheckoutReadiness } from "@/types/checkout.types";
import type { StellarAccountBalances } from "@/types/wallet.types";

export interface CheckoutReadinessInput {
  /** The wallet connected in this browser. */
  connectedAddress: string | null;
  /** The wallet linked to the account: the one that has to sign and pay. */
  accountAddress: string | null;
  /** Balances of the account's wallet. Null while they load. */
  balances: StellarAccountBalances | null;
  isUnfunded: boolean;
  /** Reading the balances failed. */
  checkFailed?: boolean;
  /** What the escrow will hold: the order amount. */
  amount: string;
}

/** Cents, so "280.00" and "280.0000000" compare without floating point. */
const toCents = (value: string): number => Math.round(Number(value) * 100);

/**
 * Whether the client can pay now, and what to fix first if not. The wallet has to be the account's,
 * exist on Stellar, hold USDC and have enough of it.
 */
export function checkoutReadiness({ connectedAddress, accountAddress, balances, isUnfunded, checkFailed = false, amount }: CheckoutReadinessInput): CheckoutReadiness {
  const issues: CheckoutIssue[] = [];
  if (!connectedAddress) issues.push("WALLET_NOT_CONNECTED");
  else if (accountAddress && connectedAddress !== accountAddress) issues.push("WRONG_WALLET");

  if (isUnfunded) {
    issues.push("ACCOUNT_NOT_ACTIVATED");
  } else if (balances === null) {
    if (checkFailed) return { status: issues.length ? "blocked" : "unverified", issues, usdcBalance: null };
    return { status: "checking", issues, usdcBalance: null };
  } else if (!balances.usdc.hasTrustline) {
    issues.push("NO_USDC_TRUSTLINE");
  } else if (toCents(balances.usdc.balance) < toCents(amount)) {
    issues.push("INSUFFICIENT_USDC");
  }

  return { status: issues.length ? "blocked" : "ready", issues, usdcBalance: balances?.usdc.balance ?? null };
}
