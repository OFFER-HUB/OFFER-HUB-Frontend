"use client";

import { useCallback, useRef, useState } from "react";
import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit";
import { useWalletKit } from "@/hooks/use-wallet-kit";
import { isWalletCancellation, toWalletErrorMessage } from "@/lib/wallet-error-messages";
import { buildUsdcTrustlineXdr, submitSignedTransaction } from "@/services/stellar.service";
import { SigningError } from "@/lib/signing/errors";
import type { SigningStatus } from "@/lib/signing/types";

export interface UseUsdcTrustlineResult {
  state: SigningStatus;
  /** Builds the USDC `changeTrust`, has the connected wallet sign it, and submits it. */
  enable: () => Promise<void>;
  reset: () => void;
  error: SigningError | null;
  transactionHash: string | null;
}

/**
 * "Enable USDC" for a connected wallet on mainnet (#522). The transaction is built and submitted
 * client-side through Stellar RPC: adding a trustline only involves the
 * user's own account, so the API has no part in it.
 *
 * @param onConfirmed called once the trustline is in a closed ledger, e.g. to
 *   re-read balances
 */
export function useUsdcTrustline(onConfirmed?: () => void): UseUsdcTrustlineResult {
  const [state, setState] = useState<SigningStatus>("idle");
  const [error, setError] = useState<SigningError | null>(null);
  const [transactionHash, setTransactionHash] = useState<string | null>(null);
  const { address, networkPassphrase } = useWalletKit();
  const inFlight = useRef(false);

  const reset = useCallback(() => {
    setState("idle");
    setError(null);
  }, []);

  const enable = useCallback(async (): Promise<void> => {
    if (inFlight.current) return;
    if (!address) {
      setError(new SigningError("NO_WALLET_CONNECTED", "Connect a wallet before enabling USDC."));
      setState("error");
      return;
    }

    inFlight.current = true;
    setError(null);

    try {
      setState("building");
      const unsignedXdr = await buildUsdcTrustlineXdr(address);

      setState("awaiting_signature");
      let signedTxXdr: string;
      try {
        ({ signedTxXdr } = await StellarWalletsKit.signTransaction(unsignedXdr, { networkPassphrase, address }));
      } catch (cause) {
        setError(
          isWalletCancellation(cause)
            ? new SigningError("USER_REJECTED", "You declined the signature request in your wallet.")
            : new SigningError(
                "API_ERROR",
                toWalletErrorMessage(cause, "Could not sign the transaction. Please try again.")
              )
        );
        setState("error");
        return;
      }

      setState("submitting");
      setTransactionHash(await submitSignedTransaction(signedTxXdr));
      setState("confirmed");
      onConfirmed?.();
    } catch (cause) {
      setError(
        new SigningError(
          "API_ERROR",
          cause instanceof Error && cause.message ? cause.message : "Could not enable USDC. Please try again."
        )
      );
      setState("error");
    } finally {
      inFlight.current = false;
    }
  }, [address, networkPassphrase, onConfirmed]);

  return { state, enable, reset, error, transactionHash };
}
