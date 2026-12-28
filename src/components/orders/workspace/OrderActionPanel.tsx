"use client";

import { useId } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  ORDER_PANELS,
  SIGNED_ACTIONS,
  WALLET_ACTION_LABEL,
  type ActionCode,
  type PanelAction,
  type PanelCtx,
  type PanelSpec,
  type PanelViewer,
} from "@/constants/order-panels";
import { useCountdown } from "@/hooks/useCountdown";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/date-formatters";
import { formatUsdc } from "@/lib/money";
import { currentMilestoneLine, milestoneActionNote } from "@/lib/orders/milestone-notes";
import { resolveNextStep } from "@/lib/orders/next-step";
import { hasDelivery, isFundingStalled, toPanelState } from "@/lib/orders/panel-state";
import type { Order } from "@/types/order.types";

interface OrderActionPanelProps {
  order: Order;
  viewer: PanelViewer;
  counterpartName: string;
  onAction: (code: ActionCode) => void;
  /** Actions whose flow exists. The others are left out, not shown disabled. */
  available: ReadonlySet<ActionCode>;
  isProcessing: boolean;
  processingAction?: ActionCode | null;
  /** The user has no wallet of their own, so they can't sign anything. */
  needsWallet?: boolean;
  /** The last action failed. The page banner says why. */
  hasError?: boolean;
  onRefresh: () => void;
  /** Shown between the text and the buttons, e.g. the checkout summary. */
  details?: React.ReactNode;
  /** The main action can't run yet; `details` says why. */
  primaryBlocked?: boolean;
  /** Id of what explains the main action, read with its label. */
  primaryDescribedBy?: string;
}

const DEFAULT_ROUNDS = 2;

const CLAIM_WALLET: PanelAction = { code: "CLAIM_WALLET", label: () => WALLET_ACTION_LABEL };

/** A name that is missing reads "the freelancer", which can start a sentence. */
const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

function panelContext(
  order: Order,
  viewer: PanelViewer,
  counterpart: string,
  deadlineAt: string | null,
  timeLeft: string | null
): PanelCtx {
  const used = order.revisionsUsed;
  const included = order.scope?.revisionsIncluded ?? DEFAULT_ROUNDS;
  const { dispute } = order;
  const isOldClosed = order.status === "CLOSED" && order.escrow?.status !== "RELEASED";

  return {
    amount: formatUsdc(order.amount),
    shortAmount: formatUsdc(order.amount, { short: true }),
    payout: order.feeBreakdown ? formatUsdc(order.feeBreakdown.payoutAmount) : null,
    counterpart,
    revisionsLeft: used === undefined ? null : Math.max(0, included - used),
    round: used ? `round ${used} of ${included}` : null,
    delivery: used === undefined ? "the delivery" : `Delivery #${used + 1}`,
    deadlineLabel: timeLeft,
    deadlineDate: deadlineAt ? formatDate(deadlineAt) : null,
    evidenceDate: dispute?.evidenceClosesAt ? formatDate(dispute.evidenceClosesAt) : null,
    mustRespond: Boolean(
      dispute &&
        dispute.status !== "RESOLVED" &&
        !dispute.respondentFirstActivityAt &&
        dispute.openedBy !== (viewer === "client" ? "BUYER" : "SELLER")
    ),
    fundingStalled: isFundingStalled(order),
    contractCreated: order.status === "ESCROW_FUNDING" || Boolean(order.escrow?.trustlessContractId),
    hasDelivery: hasDelivery(order),
    settlement: dispute ? "dispute" : isOldClosed ? "unknown" : "paid",
    fromJob: order.source === "APPLICATION",
  };
}

/** What is happening on the order and every step the viewer can take. Same shape for both sides. */
export function OrderActionPanel({
  order,
  viewer,
  counterpartName,
  onAction,
  available,
  isProcessing,
  processingAction = null,
  needsWallet = false,
  hasError = false,
  onRefresh,
  details,
  primaryBlocked = false,
  primaryDescribedBy,
}: OrderActionPanelProps): React.JSX.Element {
  const noteId = useId();
  const titleId = useId();
  const { deadlineAt, actionCode } = resolveNextStep(order, viewer === "client" ? "buyer" : "seller");
  const { label, isPast } = useCountdown(deadlineAt);
  const state = toPanelState(order);

  if (!state) {
    return (
      <Card as="section" aria-labelledby={titleId} className="p-4 workspace:p-6">
        <h2 id={titleId} className="text-title font-semibold text-text-primary">Updating…</h2>
        <p className="mt-1 text-body text-text-primary">This order changed. Refresh to see where it is.</p>
        <Button type="button" variant="secondary" fullWidth className="mt-4" onClick={onRefresh}>
          Refresh
        </Button>
      </Card>
    );
  }

  const spec: PanelSpec = ORDER_PANELS[state][viewer];
  const milestoneLine = currentMilestoneLine(order);
  const milestoneNote = milestoneActionNote(order, actionCode, viewer === "freelancer");
  const ctx = panelContext(order, viewer, counterpartName, deadlineAt, isPast ? null : label);

  const usable = (item: PanelAction | undefined): PanelAction | null =>
    item && available.has(item.code) && (item.visible?.(ctx) ?? true) ? item : null;
  const signable = (item: PanelAction | null): PanelAction | null =>
    item && needsWallet && SIGNED_ACTIONS.has(item.code) ? null : item;

  const wanted = usable(spec.primary);
  const asksForWallet = wanted !== null && signable(wanted) === null;
  const primary = asksForWallet ? CLAIM_WALLET : wanted;
  const secondary = signable(usable(spec.secondary));
  const tertiary = (spec.tertiary ?? []).filter((item) => signable(usable(item)) !== null);

  const body = asksForWallet
    ? "You need your own wallet to sign this step."
    : ((!primary && spec.bodyWithoutPrimary) || spec.body)(ctx);

  const button = (item: PanelAction, variant: "primary" | "secondary" | "tertiary"): React.JSX.Element => {
    const isRunning = isProcessing && processingAction === item.code;
    const isMain = variant === "primary" && item.code !== CLAIM_WALLET.code;
    const describedBy = isMain ? [primaryDescribedBy, spec.note && noteId].filter(Boolean).join(" ") || undefined : undefined;
    return (
      <Button
        key={item.code}
        type="button"
        variant={variant}
        fullWidth={variant !== "tertiary"}
        loading={isRunning}
        disabled={isProcessing || (isMain && primaryBlocked)}
        aria-describedby={describedBy}
        onClick={() => onAction(item.code)}
      >
        {item.label(ctx)}
      </Button>
    );
  };

  return (
    <Card as="section" aria-labelledby={titleId} className="p-4 workspace:p-6">
      <h2 id={titleId} className="text-title font-semibold text-text-primary">{capitalize(spec.title(ctx))}</h2>
      {milestoneLine && (
        <p className="mt-2 inline-block rounded-lg px-2 py-0.5 text-helper font-semibold text-primary shadow-inset">
          {milestoneLine}
        </p>
      )}
      <p className="mt-1 text-body text-text-primary">{capitalize(body)}</p>
      {milestoneNote && <p className="mt-2 text-helper text-text-secondary">{milestoneNote}</p>}
      {details && !asksForWallet && <div className="mt-4 space-y-4">{details}</div>}

      {(primary || secondary) && (
        <div className={cn("mt-4 grid gap-3", primary && secondary && "workspace:grid-cols-2")}>
          {primary && button(primary, "primary")}
          {secondary && button(secondary, "secondary")}
        </div>
      )}
      {spec.note && <p id={noteId} className="mt-2 text-center text-helper text-text-secondary">{spec.note(ctx)}</p>}
      {tertiary.length > 0 && (
        <div className="mt-2 flex flex-col items-center workspace:flex-row workspace:justify-center">
          {tertiary.map((item) => button(item, "tertiary"))}
        </div>
      )}
      {hasError && <p className="mt-3 text-helper text-danger">Something went wrong. Try again.</p>}
    </Card>
  );
}
