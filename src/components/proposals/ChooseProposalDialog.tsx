"use client";

import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { FeeBreakdownNote } from "@/components/fees/FeeBreakdownNote";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CHOOSE_COPY } from "@/constants/proposals-copy";
import { useChooseProposal } from "@/hooks/useChooseProposal";
import { useFocusTrapModal } from "@/hooks/useFocusTrapModal";
import { getInitials, getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { formatUsdc } from "@/lib/money";
import type { Application } from "@/types/application.types";

interface ChooseProposalDialogProps {
  proposal: Application;
  /** What the order costs when the proposal has no rate of its own. */
  budget: string | number;
  deliveryDays?: number | null;
  /** The job is paid in milestones: they are left out if the proposal asks for another amount. */
  hasMilestones?: boolean;
  onClose: () => void;
  /** The job or the proposal changed since the page loaded. */
  onStale?: () => void;
}

/** Confirms the choice of a proposal and goes to its new order. A bottom sheet on phones. Render it only while open. */
export function ChooseProposalDialog({
  proposal,
  budget,
  deliveryDays,
  hasMilestones = false,
  onClose,
  onStale,
}: ChooseProposalDialogProps): React.JSX.Element {
  const id = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);
  const { choose, isChoosing, error, droppedOrderId, openOrder } = useChooseProposal(onStale);
  const { dialogRef } = useFocusTrapModal({ isOpen: true, onClose, isBlocking: isChoosing });

  // Not the main button: Enter right after opening must not choose anyone
  useEffect(() => cancelRef.current?.focus(), []);

  const name = getMarketplaceUserDisplayName(proposal.freelancer);
  const amount = proposal.proposedRate || budget;
  const willDropMilestones =
    hasMilestones && Boolean(proposal.proposedRate) && Math.round(Number(proposal.proposedRate) * 100) !== Math.round(Number(budget) * 100);
  const terms = [
    formatUsdc(amount),
    deliveryDays ? `${deliveryDays} day${deliveryDays === 1 ? "" : "s"}` : null,
  ].filter(Boolean);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/50" onClick={isChoosing ? undefined : onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-body`}
        tabIndex={-1}
        className="relative max-h-[90dvh] w-full space-y-4 overflow-y-auto rounded-t-2xl bg-surface p-6 shadow-raised outline-none sm:max-w-[480px] sm:rounded-2xl"
      >
        <h2 id={`${id}-title`} className="text-title font-bold text-text-primary">
          {CHOOSE_COPY.title(name)}
        </h2>

        <Card elevation="inset" padding="sm" className="flex items-center gap-3">
          {proposal.freelancer?.avatarUrl ? (
            <img src={proposal.freelancer.avatarUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-body font-semibold text-white"
            >
              {getInitials(name)}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-body font-semibold text-text-primary">{name}</p>
            <p className="text-helper text-text-secondary">{terms.join(" · ")}</p>
          </div>
        </Card>

        <div id={`${id}-body`} className="space-y-2">
          <p className="text-body text-text-primary">{CHOOSE_COPY.body}</p>
          <p className="text-helper text-text-secondary">{CHOOSE_COPY.detail}</p>
        </div>

        <FeeBreakdownNote amount={amount} audience="client" showRefundNote />

        {(willDropMilestones || droppedOrderId) && (
          <Card elevation="inset" padding="sm" role={droppedOrderId ? "status" : undefined}>
            <p className="text-body text-text-primary">
              {droppedOrderId ? CHOOSE_COPY.milestonesDropped : CHOOSE_COPY.milestonesWillDrop}
            </p>
          </Card>
        )}

        {error && (
          <p role="alert" className="text-body font-medium text-danger">
            {error}
          </p>
        )}

        {droppedOrderId ? (
          <div className="flex justify-end">
            <Button type="button" onClick={openOrder}>
              {CHOOSE_COPY.goToOrder}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button ref={cancelRef} type="button" variant="secondary" onClick={onClose} disabled={isChoosing}>
              {CHOOSE_COPY.cancel}
            </Button>
            <Button type="button" loading={isChoosing} onClick={() => void choose(proposal.id)}>
              {isChoosing ? CHOOSE_COPY.confirming : CHOOSE_COPY.confirm}
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
