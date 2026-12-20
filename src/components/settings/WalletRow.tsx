"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { NEUMORPHIC_INSET } from "@/lib/styles";
import { WalletAddress } from "@/components/ui/WalletAddress";
import type { ConnectedWallet } from "@/lib/api/wallet-connect";

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export interface WalletRowProps {
  wallet: ConnectedWallet;
  busy: boolean;
  onSetPrimary: (wallet: ConnectedWallet) => void;
  onReconnect: (wallet: ConnectedWallet) => void;
  onDisconnect: (wallet: ConnectedWallet) => void;
}

export function WalletRow({
  wallet,
  busy,
  onSetPrimary,
  onReconnect,
  onDisconnect,
}: WalletRowProps): React.JSX.Element {
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);

  return (
    <div className={cn(NEUMORPHIC_INSET, "rounded-2xl p-4 flex flex-col gap-3")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <WalletAddress address={wallet.publicKey} />
        <div className="flex items-center gap-2">
          {wallet.isPrimary && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              <Icon path={ICON_PATHS.star} size="sm" />
              Primary
            </span>
          )}
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold",
              wallet.isActive ? "bg-success/10 text-success" : "bg-text-secondary/10 text-text-secondary"
            )}
          >
            {wallet.isActive ? "Active" : "Disconnected"}
          </span>
        </div>
      </div>

      <p className="text-xs text-text-secondary">Connected {formatDate(wallet.createdAt)}</p>

      <div className="flex flex-wrap gap-2">
        {wallet.isActive ? (
          <>
            {!wallet.isPrimary && (
              <Button
                type="button"
                disabled={busy}
                onClick={() => onSetPrimary(wallet)}
                variant="secondary"
                size="sm"
              >
                Set as primary
              </Button>
            )}

            {confirmingDisconnect ? (
              <>
                <Button
                  type="button"
                  onClick={() => onDisconnect(wallet)}
                  variant="secondary"
                  size="sm"
                  loading={busy}
                  className="text-danger hover:text-danger-hover"
                >
                  Confirm disconnect
                </Button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmingDisconnect(false)}
                  className="px-4 py-2 text-xs font-medium text-text-secondary cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </>
            ) : (
              <Button
                type="button"
                disabled={busy}
                onClick={() => setConfirmingDisconnect(true)}
                variant="secondary"
                size="sm"
                className="text-danger hover:text-danger-hover"
              >
                Disconnect
              </Button>
            )}
          </>
        ) : (
          <Button
            type="button"
            onClick={() => onReconnect(wallet)}
            variant="secondary"
            size="sm"
            loading={busy}
          >
            Activate
          </Button>
        )}
      </div>
    </div>
  );
}
