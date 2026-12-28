"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon, ICON_PATHS, LoadingSpinner } from "@/components/ui/Icon";
import { GET_XLM_URL } from "@/components/wallet/UsdcReadinessPrompt";
import { WalletConnectModal } from "@/components/wallet/WalletConnectModal";
import { CHECKOUT_COPY as COPY } from "@/constants/checkout-copy";
import { useUsdcTrustline } from "@/hooks/useUsdcTrustline";
import { formatUsdc } from "@/lib/money";
import type { CheckoutIssue, CheckoutReadiness } from "@/types/checkout.types";

interface CheckoutReadinessListProps {
  readiness: CheckoutReadiness;
  amount: string;
  /** The wallet linked to the account, to name it when another one is connected. */
  accountAddress: string | null;
  onRecheck: () => void;
  /** Lets the Pay button point at the first thing to fix. */
  id: string;
}

const short = (address: string): string => `${address.slice(0, 4)}…${address.slice(-4)}`;

/** Each thing that stops the payment, with the one action that fixes it. */
export function CheckoutReadinessList({ readiness, amount, accountAddress, onRecheck, id }: CheckoutReadinessListProps): React.JSX.Element {
  const [isConnecting, setIsConnecting] = useState(false);
  const trustline = useUsdcTrustline(onRecheck);
  const isEnabling = ["building", "awaiting_signature", "submitting"].includes(trustline.state);

  const text = (issue: CheckoutIssue): string => {
    switch (issue) {
      case "WRONG_WALLET":
        return COPY.issue.WRONG_WALLET.text(accountAddress ? short(accountAddress) : "the wallet");
      case "INSUFFICIENT_USDC":
        return COPY.issue.INSUFFICIENT_USDC.text(formatUsdc(amount), formatUsdc(readiness.usdcBalance ?? "0"));
      default:
        return COPY.issue[issue].text();
    }
  };

  const fix = (issue: CheckoutIssue): React.JSX.Element => {
    const label = COPY.issue[issue].fix;
    switch (issue) {
      case "WALLET_NOT_CONNECTED":
      case "WRONG_WALLET":
        return (
          <Button type="button" size="sm" variant="secondary" className="min-h-11" onClick={() => setIsConnecting(true)}>
            {label}
          </Button>
        );
      case "ACCOUNT_NOT_ACTIVATED":
        return (
          <a href={GET_XLM_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-body font-semibold text-primary hover:underline">
            {label}
            <Icon path={ICON_PATHS.externalLink} size="sm" />
          </a>
        );
      case "NO_USDC_TRUSTLINE":
        return (
          <Button type="button" size="sm" variant="secondary" className="min-h-11" loading={isEnabling} onClick={() => void trustline.enable()}>
            {isEnabling ? COPY.enablingUsdc : label}
          </Button>
        );
      case "INSUFFICIENT_USDC":
        return (
          <ButtonLink href="/app/wallet" size="sm" variant="secondary" className="min-h-11">
            {label}
          </ButtonLink>
        );
    }
  };

  return (
    <div id={id} aria-label={COPY.readinessLabel} role="group" className="rounded-xl bg-background p-3 shadow-inset">
      {readiness.status === "checking" && (
        <p className="flex items-center gap-2 text-body text-text-secondary">
          <LoadingSpinner size="sm" className="text-primary" />
          {COPY.checking}
        </p>
      )}
      {readiness.status === "ready" && (
        <p className="flex items-center gap-2 text-body text-text-primary">
          <Icon path={ICON_PATHS.checkCircle} size="sm" className="shrink-0 text-success-fg" />
          {COPY.ready}
        </p>
      )}
      {readiness.status === "unverified" && (
        <p className="flex items-start gap-2 text-body text-text-primary">
          <Icon path={ICON_PATHS.infoCircle} size="sm" className="mt-0.5 shrink-0 text-primary" />
          {COPY.unverified}
        </p>
      )}
      {readiness.issues.length > 0 && (
        <ul className="space-y-3">
          {readiness.issues.map((issue) => (
            <li key={issue} className="flex flex-col gap-2 workspace:flex-row workspace:items-center workspace:justify-between">
              <span className="flex items-start gap-2 text-body text-text-primary">
                <Icon path={ICON_PATHS.alertCircle} size="sm" className="mt-0.5 shrink-0 text-warning" />
                {text(issue)}
              </span>
              <span className="shrink-0">{fix(issue)}</span>
            </li>
          ))}
        </ul>
      )}
      {trustline.error && <p role="alert" className="mt-2 text-helper text-danger">{COPY.enableFailed}</p>}
      {(readiness.status === "blocked" || readiness.status === "unverified") && (
        <button type="button" onClick={onRecheck} className="mt-2 min-h-11 text-helper font-semibold text-primary hover:underline">
          {COPY.recheck}
        </button>
      )}
      <WalletConnectModal isOpen={isConnecting} onClose={() => setIsConnecting(false)} onConnected={() => setIsConnecting(false)} liveAddress={null} />
    </div>
  );
}
