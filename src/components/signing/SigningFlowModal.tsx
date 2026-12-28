"use client";

import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Icon, ICON_PATHS, LoadingSpinner } from "@/components/ui/Icon";
import { ConnectedWalletReadiness } from "@/components/wallet/ConnectedWalletReadiness";
import { useFocusTrapModal } from "@/hooks/useFocusTrapModal";
import { cn } from "@/lib/cn";
import { errorCopy, getStepInfo, milestoneProgress } from "@/lib/escrow-signing-copy";
import { explorerUrl } from "@/lib/explorer";
import type { SigningFlow } from "@/lib/signing/types";
import { currentWalletName } from "@/lib/signing/wallet";
import type { SigningState } from "./SigningFlowProvider";

const TITLE_ID = "signing-flow-title";

interface SigningFlowModalProps {
  flow: SigningFlow<unknown>;
  state: SigningState;
  onRetry: () => void;
  onChangeWallet: () => void;
  onClose: () => void;
}

function StepDots({ count, current, isDone }: { count: number; current: number; isDone: boolean }): React.JSX.Element {
  return (
    <div aria-hidden="true" className="flex items-center gap-2">
      {Array.from({ length: count }, (_, index) => {
        const isPast = isDone || index < current;
        return (
          <span
            key={index}
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-full",
              isPast ? "bg-primary text-white" : index === current ? "border-2 border-primary bg-surface" : "shadow-inset"
            )}
          >
            {isPast && <Icon path={ICON_PATHS.check} size="sm" className="h-3 w-3" />}
            {!isPast && index === current && <span className="h-2 w-2 rounded-full bg-primary" />}
          </span>
        );
      })}
    </div>
  );
}

function Message({ icon, title, text }: { icon: React.ReactNode; title: string; text?: string }): React.JSX.Element {
  return (
    <div className="flex gap-3 rounded-xl bg-background p-4 shadow-inset">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 space-y-1">
        <p className="text-body font-semibold text-text-primary">{title}</p>
        {text && <p className="text-body text-text-primary [overflow-wrap:anywhere]">{text}</p>}
      </div>
    </div>
  );
}

/** Shows the running signing flow: which step it is on, what to do in the wallet, and how it ended. */
export function SigningFlowModal({ flow, state, onRetry, onChangeWallet, onClose }: SigningFlowModalProps): React.JSX.Element {
  const { status, stepIndex, error, txs, progress } = state;
  const copy = getStepInfo(flow.steps[stepIndex].operation);
  const isSubmitting = status === "submitting";
  const isOver = status === "done" || status === "error";
  const hasSteps = flow.steps.length > 1;
  const { dialogRef } = useFocusTrapModal({ isOpen: true, onClose, isBlocking: isSubmitting });

  const spinner = <LoadingSpinner size="sm" className="text-primary" />;
  const check = <Icon path={ICON_PATHS.check} size="md" className="text-success-fg" />;
  const failure = error && errorCopy(error);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center workspace:items-center workspace:p-4">
      {/* A tap outside never stops a signature */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={isOver ? onClose : undefined} />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        className="relative max-h-dvh w-full animate-scale-in space-y-4 overflow-y-auto rounded-t-3xl bg-surface p-4 shadow-raised outline-none workspace:max-w-[480px] workspace:rounded-3xl workspace:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={TITLE_ID} className="text-lg font-bold text-text-primary">
            {flow.title}
          </h2>
          {hasSteps && <StepDots count={flow.steps.length} current={stepIndex} isDone={status === "done"} />}
        </div>

        <div aria-live="polite" className="space-y-4">
          {status !== "done" && (
            <p className="text-body text-text-primary">
              {hasSteps && (
                <span className="text-caption text-text-secondary">
                  Step {stepIndex + 1} of {flow.steps.length} ·{" "}
                </span>
              )}
              {copy.stepName}
              {progress && (
                <span className="block text-caption text-text-secondary">{milestoneProgress(progress)}</span>
              )}
            </p>
          )}
          {status === "building" && <Message icon={spinner} title="Preparing the transaction…" />}
          {status === "awaiting_signature" && (
            <>
              <Message
                icon={<Icon path={ICON_PATHS.creditCard} size="md" className="text-primary" />}
                title={`Confirm in ${currentWalletName() ?? "your wallet"}`}
                text={copy.awaiting}
              />
              <p className="text-helper text-text-secondary">Check the amount and the contract before signing.</p>
            </>
          )}
          {isSubmitting && <Message icon={spinner} title={copy.submitting} text="Keep this page open." />}
          {status === "confirmed" && <Message icon={check} title={copy.confirmed} />}
          {status === "done" && <Message icon={check} title={flow.doneText} />}
          {status === "error" && failure && (
            <>
              <Message
                icon={<Icon path={ICON_PATHS.alertCircle} size="md" className="text-danger" />}
                title={failure.title}
                text={failure.message}
              />
              {flow.savedText && <p className="text-helper text-text-secondary">{flow.savedText}</p>}
            </>
          )}
        </div>

        {(error?.code === "WALLET_REQUIRED" || error?.code === "TRUSTLINE_REQUIRED") && <ConnectedWalletReadiness />}

        {isOver && txs.length > 0 && (
          <div className="flex flex-wrap gap-x-4">
            {txs.map((tx) => (
              <a
                key={tx.hash}
                href={explorerUrl("tx", tx.hash)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View the ${tx.label} transaction on Stellar`}
                className="inline-flex min-h-11 items-center gap-1.5 text-body font-semibold text-primary hover:underline"
              >
                {txs.length > 1 ? tx.label : "View transaction"}
                <Icon path={ICON_PATHS.externalLink} size="sm" />
              </a>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2">
          {status === "done" && (
            <Button type="button" fullWidth onClick={onClose}>
              Done
            </Button>
          )}
          {status === "error" && (
            <Button type="button" fullWidth onClick={onRetry}>
              {hasSteps ? `Retry step ${stepIndex + 1}` : "Retry"}
            </Button>
          )}
          {(status === "awaiting_signature" || error?.code === "USER_REJECTED" || error?.code === "WRONG_SIGNER") && (
            <Button type="button" variant="secondary" fullWidth onClick={onChangeWallet}>
              Use another wallet
            </Button>
          )}
          {!isSubmitting && status !== "done" && (
            <Button type="button" variant="tertiary" fullWidth onClick={onClose}>
              Cancel
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
