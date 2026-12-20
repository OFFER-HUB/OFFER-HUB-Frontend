import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit";
import { STELLAR_NETWORK } from "@/config/wallet";

/** For an unclaimed custodial wallet, which can't sign any more (testnet sandbox). */
export const CLAIM_WALLET_MESSAGE =
  "Your wallet is still custodial, and OfferHub no longer signs for you. Claim it with your own wallet in Settings to continue.";

/** Mainnet has no custodial wallets to claim. */
export const CONNECT_WALLET_MESSAGE =
  "OfferHub no longer signs for you. Connect your own Stellar wallet (Varial, Lobstr or xBull) to continue.";

export function externalWalletRequiredMessage(): string {
  return STELLAR_NETWORK === "public" ? CONNECT_WALLET_MESSAGE : CLAIM_WALLET_MESSAGE;
}

/** Name of the connected wallet, or null when the kit doesn't know it. */
export function currentWalletName(): string | null {
  try {
    const name = StellarWalletsKit.selectedModule?.productName ?? null;
    // Freighter was renamed Varial (Oct 2026); the kit still reports the old name
    return name === "Freighter" ? "Varial" : name;
  } catch {
    return null;
  }
}
