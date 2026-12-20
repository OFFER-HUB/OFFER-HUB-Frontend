"use client";

import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NEUMORPHIC_INSET } from "@/lib/styles";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import {
  OrderNoticeRow,
  OrderStatusCallout,
  orderCalloutBorder,
} from "@/components/orders/OrderStatusCallout";
import type { OrderStatus } from "@/types/order.types";

interface SellerStatusPanelProps {
  status: OrderStatus;
  /**
   * Terminal escrow outcome, when there is one. `order.status` alone
   * settles on the same CLOSED value whether the order was released or
   * refunded — this is what tells the two apart so the freelancer isn't
   * left staring at an empty panel wondering what happened.
   */
  escrowStatus?: string;
  /** This freelancer has already flagged the work as delivered. */
  isWorkCompleted: boolean;
  /** An action is already running — the completion button is disabled. */
  isProcessing: boolean;
  onMarkCompleted: () => void;
  onRequestDispute: () => void;
}

/**
 * Where the order stands from the freelancer's side, plus the one action they
 * own: declaring the work delivered.
 *
 * Everything before `IN_PROGRESS` is a waiting state — the client drives it —
 * so those branches deliberately render information and no controls.
 */
export function SellerStatusPanel({
  status,
  escrowStatus,
  isWorkCompleted,
  isProcessing,
  onMarkCompleted,
  onRequestDispute,
}: SellerStatusPanelProps): React.JSX.Element {
  const wasRefunded = status === "REFUNDED" || escrowStatus === "REFUNDED";
  return (
    <Card>
      <h2 className="text-lg font-semibold text-text-primary mb-4">Order Status</h2>

      {status === "ORDER_CREATED" && (
        <div
          className={cn(
            "p-5 rounded-xl",
            NEUMORPHIC_INSET,
            "border-l-4",
            orderCalloutBorder("warning")
          )}
        >
          <OrderNoticeRow tone="warning" iconPath={ICON_PATHS.clock}>
            Waiting for the client to confirm the order and lock the payment.
          </OrderNoticeRow>
        </div>
      )}

      {status === "FUNDS_RESERVED" && (
        <div
          className={cn(
            "p-5 rounded-xl",
            NEUMORPHIC_INSET,
            "border-l-4",
            orderCalloutBorder("primary")
          )}
        >
          <OrderNoticeRow tone="primary" iconPath={ICON_PATHS.lock}>
            Client has confirmed the order. Waiting for secure payment setup.
          </OrderNoticeRow>
        </div>
      )}

      {(status === "IN_PROGRESS" || status === "DELIVERED") && (
        <div className="space-y-4">
          <OrderStatusCallout
            tone={isWorkCompleted ? "success" : "primary"}
            iconPath={isWorkCompleted ? ICON_PATHS.check : ICON_PATHS.briefcase}
            title={isWorkCompleted ? "Waiting for Client Review" : "Ready to Start"}
            description={
              isWorkCompleted
                ? "You have marked the work as completed. Waiting for the client to review and release funds."
                : "Payment is secured. You can now start working on this order! When finished, mark as completed."
            }
          />

          {!isWorkCompleted && (
            <div className={cn("p-3 rounded-lg", NEUMORPHIC_INSET)}>
              <h3 className="text-xs font-medium text-text-secondary mb-2">Actions</h3>
              <Button
                type="button"
                onClick={onMarkCompleted}
                variant="secondary"
                size="sm"
                fullWidth
                loading={isProcessing}
                iconLeft={<Icon path={ICON_PATHS.check} size="sm" />}
                className="text-success-fg hover:text-success-fg"
              >
                {isProcessing ? "Marking..." : "Mark as Completed"}
              </Button>
            </div>
          )}

          {isWorkCompleted && (
            <div className={cn("p-3 rounded-lg", NEUMORPHIC_INSET)}>
              <h3 className="text-xs font-medium text-text-secondary mb-2">Need help?</h3>
              <p className="text-body text-text-primary mb-2">
                If the client doesn&apos;t respond, you can open a dispute.
              </p>
              <Button
                type="button"
                onClick={onRequestDispute}
                variant="secondary"
                size="sm"
                fullWidth
                iconLeft={<Icon path={ICON_PATHS.flag} size="sm" />}
                className="text-danger hover:text-danger-hover"
              >
                Open Dispute
              </Button>
            </div>
          )}
        </div>
      )}

      {status === "RELEASE_REQUESTED" && (
        <OrderStatusCallout
          tone="primary"
          iconPath={ICON_PATHS.clock}
          title="Release in Progress"
          description="The client has released your payment. It's being finalized on-chain and should reflect shortly."
        />
      )}

      {status === "REFUND_REQUESTED" && (
        <OrderStatusCallout
          tone="warning"
          iconPath={ICON_PATHS.clock}
          title="Refund in Progress"
          description="The client has requested a refund for this order. It's being finalized on-chain."
        />
      )}

      {status === "DISPUTED" && (
        <OrderStatusCallout
          tone="warning"
          iconPath={ICON_PATHS.flag}
          title="Order in Dispute"
          description="This order is under review. An admin will resolve the dispute and you'll be notified of the outcome."
        />
      )}

      {(status === "CANCELLED" || status === "EXPIRED") && (
        <OrderStatusCallout
          tone="warning"
          iconPath={ICON_PATHS.flag}
          title={status === "CANCELLED" ? "Order Cancelled" : "Order Expired"}
          description="This order ended before any funds were locked in escrow."
        />
      )}

      {(status === "COMPLETED" || status === "RELEASED" || status === "REFUNDED" || status === "CLOSED") &&
        (wasRefunded ? (
          <OrderStatusCallout
            tone="warning"
            iconPath={ICON_PATHS.arrowLeft}
            title="Order Refunded"
            description="This order was closed after the client requested a refund. The funds were returned to the client, so no payout applies to this order."
          />
        ) : (
          <OrderStatusCallout
            tone="success"
            iconPath={ICON_PATHS.check}
            title="Order Completed"
            description="The client released your payment. See the payout tracker below for its status."
          />
        ))}
    </Card>
  );
}
