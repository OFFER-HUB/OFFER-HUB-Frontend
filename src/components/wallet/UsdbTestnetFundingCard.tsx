"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { NEUMORPHIC_CARD, PRIMARY_BUTTON } from "@/lib/styles";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { useSigningFlow } from "@/components/signing/SigningFlowProvider";
import { toSigningError } from "@/lib/signing/errors";
import { testnetFunds } from "@/lib/signing/flows";

export interface UsdbTestnetFundingCardProps {
  className?: string;
}

/**
 * Testnet-only utility: BlindPay's development instances settle every
 * quote/payout in USDB, their own test stablecoin, not the USDC a wallet
 * otherwise holds. Custodial wallets get this automatically server-side;
 * an external (SWK) wallet has no server-side key, so it needs to sign for
 * its own USDB trustline here before it can complete a test payout.
 *
 * Only rendered on testnet for an external wallet — see the caller in
 * `app/wallet/page.tsx`.
 */
export function UsdbTestnetFundingCard({ className }: UsdbTestnetFundingCardProps): React.JSX.Element {
  const { start } = useSigningFlow();
  const [error, setError] = useState<string | null>(null);

  function getFunds(): void {
    setError(null);
    start(testnetFunds, { input: undefined }).catch((cause: unknown) => setError(toSigningError(cause).message));
  }

  return (
    <div className={cn(NEUMORPHIC_CARD, className)}>
      <h2 className="text-lg font-semibold text-text-primary mb-1 flex items-center gap-2">
        <Icon path={ICON_PATHS.creditCard} size="md" className="text-primary" />
        Testnet funds
      </h2>
      <p className="text-sm text-text-secondary mb-4">
        BlindPay's test environment settles payouts in its own test currency (USDB), not real USDC.
        Get some to try out a full payout on testnet.
      </p>
      <button
        type="button"
        onClick={getFunds}
        className={cn(PRIMARY_BUTTON, "justify-center")}
      >
        <Icon path={ICON_PATHS.creditCard} size="sm" />
        <span>Get Testnet USDB</span>
      </button>
      {error && (
        <p role="alert" className="mt-3 text-body text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
