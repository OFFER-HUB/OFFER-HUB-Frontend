"use client";

import { useWalletKit } from "@/hooks/use-wallet-kit";
import { useWalletBalance } from "@/hooks/useWalletBalance";
import { checkoutReadiness } from "@/lib/checkout/readiness";
import { useAuthStore } from "@/stores/auth-store";
import type { CheckoutReadiness } from "@/types/checkout.types";

export interface UseCheckoutReadinessResult extends CheckoutReadiness {
  /** Reads the balances again, e.g. after enabling USDC or adding funds. */
  recheck: () => void;
}

/** Whether the connected wallet can pay this amount now (H-06). */
export function useCheckoutReadiness(amount: string): UseCheckoutReadinessResult {
  const { address } = useWalletKit();
  const accountAddress = useAuthStore((s) => s.user?.wallet?.publicKey ?? null);
  const { balances, isUnfunded, error, refresh } = useWalletBalance();
  return {
    ...checkoutReadiness({ connectedAddress: address, accountAddress, balances, isUnfunded, checkFailed: error !== null, amount }),
    recheck: refresh,
  };
}
