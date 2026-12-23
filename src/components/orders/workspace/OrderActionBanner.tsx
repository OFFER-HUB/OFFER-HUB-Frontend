"use client";

import { Button } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { ActionBanner } from "@/components/workspace";
import { COMING_SOON, STATUS_COPY, WAITING_COPY, YOUR_TURN_COPY, type BannerContext } from "@/constants/order-banner-copy";
import { WALLET_ACTION_LABEL } from "@/constants/order-panels";
import { getStatusEntry } from "@/constants/status-map";
import { useCountdown } from "@/hooks/useCountdown";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/date-formatters";
import { currentMilestoneLine, milestoneActionNote } from "@/lib/orders/milestone-notes";
import { resolveNextStep, type ViewerRole } from "@/lib/orders/next-step";
import type { Order, OrderNextAction } from "@/types/order.types";

export type OrderActionHandlers = Partial<Record<OrderNextAction, () => void>>;

interface OrderActionBannerProps {
  order: Order;
  /** Null for somebody who is not part of the order. */
  viewer: ViewerRole | null;
  counterpartName: string;
  /** What the main button does. An action without a handler shows as "Coming soon". */
  handlers: OrderActionHandlers;
  isProcessing: boolean;
  /** Set for a user without their own wallet: they get one before they can sign. */
  onGetWallet?: () => void;
}

/** These open a page or a card instead of asking for a signature. */
const UNSIGNED_ACTIONS: ReadonlySet<OrderNextAction> = new Set<OrderNextAction>(["RESPOND_DISPUTE", "SIGN_PAYOUT"]);

const DAY_MS = 24 * 60 * 60 * 1000;

function inWords(msLeft: number, label: string): string {
  const days = Math.floor(msLeft / DAY_MS);
  return days >= 1 ? `in ${days} day${days === 1 ? "" : "s"}` : `in ${label}`;
}

/** The first thing on the order page: whose move it is, what to do and until when. */
export function OrderActionBanner({
  order,
  viewer,
  counterpartName,
  handlers,
  isProcessing,
  onGetWallet,
}: OrderActionBannerProps): React.JSX.Element {
  const { banner, actionCode, deadlineAt } = resolveNextStep(order, viewer);
  const { msLeft, label, isUrgent, isPast } = useCountdown(deadlineAt);
  const isYourTurn = banner === "your-turn" || banner === "danger";
  const copy = viewer && (isYourTurn ? YOUR_TURN_COPY : WAITING_COPY)[actionCode];

  if (banner === "info" || !copy) {
    const status = STATUS_COPY[order.status];
    return (
      <ActionBanner
        variant={banner === "info" ? "info" : "waiting"}
        title={status?.title ?? getStatusEntry("order", order.status).label}
        body={status?.body}
      />
    );
  }

  const context: BannerContext = {
    name: counterpartName,
    delivery: order.revisionsUsed === undefined ? "the delivery" : `Delivery #${order.revisionsUsed + 1}`,
    left: label ?? "",
    date: deadlineAt ? formatDate(deadlineAt) : "",
    relative: msLeft !== null && label ? inWords(msLeft, label) : "",
    fromJob: order.source === "APPLICATION",
  };
  const timed = deadlineAt && copy.timed && (isPast ? `Overdue since ${context.date}.` : copy.timed(context));
  const milestoneLine = currentMilestoneLine(order);
  const milestoneNote = viewer && milestoneActionNote(order, actionCode, viewer === "seller");
  const needsWallet = onGetWallet !== undefined && !UNSIGNED_ACTIONS.has(actionCode) && handlers[actionCode] !== undefined;
  const handler = needsWallet ? onGetWallet : handlers[actionCode];

  return (
    <ActionBanner
      variant={banner}
      title={copy.title(context)}
      body={
        (timed || copy.body || milestoneLine) && (
          <>
            {milestoneLine && <p className="font-semibold text-text-primary">{milestoneLine}</p>}
            {(timed || copy.body) && (
              <p>
                {timed && (
                  <span
                    title={formatDateTime(deadlineAt)}
                    className={cn(isUrgent && "inline-flex items-center gap-1 font-semibold text-danger")}
                  >
                    {isUrgent && <Icon path={ICON_PATHS.clock} size="sm" />}
                    {timed}
                  </span>
                )}
                {timed && copy.body && " "}
                {copy.body?.(context)}
              </p>
            )}
            {milestoneNote && <p className="text-helper text-text-secondary">{milestoneNote}</p>}
          </>
        )
      }
      primary={
        isYourTurn &&
        copy.button && (
          <Button
            type="button"
            variant={banner === "danger" ? "danger" : "primary"}
            onClick={handler}
            disabled={!handler}
            loading={isProcessing}
            title={handler ? undefined : COMING_SOON}
          >
            {needsWallet ? WALLET_ACTION_LABEL : copy.button}
          </Button>
        )
      }
    />
  );
}
