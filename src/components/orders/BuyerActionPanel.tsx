"use client";

import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon, ICON_PATHS, LoadingSpinner } from "@/components/ui/Icon";
import { PaymentCountdown } from "@/components/orders/PaymentCountdown";
import { OrderStatusCallout } from "@/components/orders/OrderStatusCallout";
import type { OrderStatus } from "@/types/order.types";
import { formatDateTime } from "@/lib/date-formatters";
import { formatUsdc } from "@/lib/money";

interface BuyerActionPanelProps {
  status: OrderStatus;
  amount?: string;
  /** When the order expires if it is still unpaid. */
  paymentDueAt?: string | null;
  isWorkCompleted: boolean;
  /**
   * The backend will answer a direct refund with `REFUND_REQUIRES_DISPUTE`
   * (delivered, or a milestone already completed). Hide the one-click refund
   * and point the buyer at a dispute instead. Implied by `status === "DELIVERED"`.
   */
  refundRequiresDispute?: boolean;
  isProcessing: boolean;
  isExternalWallet?: boolean;
  onConfirmOrder: () => void;
  onCancelOrder: () => void;
  onStartSecurePayment: () => void;
  onSignFundEscrow?: () => void;
  onRequestRelease: () => void;
  onRequestDispute: () => void;
  onRequestRefund: () => void;
}

export function BuyerActionPanel({
  status,
  amount,
  paymentDueAt,
  isWorkCompleted,
  refundRequiresDispute = false,
  isProcessing,
  isExternalWallet = false,
  onConfirmOrder,
  onCancelOrder,
  onStartSecurePayment,
  onSignFundEscrow,
  onRequestRelease,
  onRequestDispute,
  onRequestRefund,
}: BuyerActionPanelProps): React.JSX.Element {
  const formattedAmount = amount ? formatUsdc(amount) : null;
  const isDelivered = status === "DELIVERED" || isWorkCompleted;
  const refundGoesThroughDispute = status === "DELIVERED" || refundRequiresDispute;
  // With an external wallet the release is signed on-chain, and the contract only
  // lets the client sign after the freelancer signs "delivered". Offering the button
  // earlier just ends in a "not your turn" error, so it unlocks once they deliver.
  const releaseWaitsForDelivery = isExternalWallet && !isDelivered;

  return (
    <Card className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-border-light">
        <div>
          <h2 className="text-title font-bold text-text-primary">Order Action</h2>
          <p className="text-helper text-text-secondary mt-0.5">Escrow Payment Gateway</p>
        </div>
        <span className="text-caption font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
          Client Action
        </span>
      </div>

      {paymentDueAt && (status === "ORDER_CREATED" || status === "FUNDS_RESERVED") && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-body text-text-primary">Pay by {formatDateTime(paymentDueAt)}</p>
          <PaymentCountdown dueAt={paymentDueAt} />
        </div>
      )}

      {status === "ORDER_CREATED" && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-background border border-border-light space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                <Icon path={ICON_PATHS.lock} size="sm" />
              </div>
              <div className="space-y-1">
                <h3 className="text-body font-bold text-text-primary">Smart Escrow Protection</h3>
                <p className="text-body text-text-primary">
                  {isExternalWallet
                    ? "Lock funds directly in the Soroban escrow contract by signing with your connected wallet."
                    : "Confirm this order to start locking the payment in escrow. The freelancer will be notified immediately to start work."}
                </p>
              </div>
            </div>

            {formattedAmount && (
              <div className="pt-2 border-t border-border-light flex items-center justify-between text-xs">
                <span className="text-text-secondary font-medium">Reservation Total:</span>
                <span className="font-mono font-bold text-primary text-sm">{formattedAmount}</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {isExternalWallet ? (
              <Button
                type="button"
                onClick={onStartSecurePayment}
                fullWidth
                loading={isProcessing}
                iconLeft={<Icon path={ICON_PATHS.lock} size="sm" />}
              >
                {isProcessing ? "Processing..." : "Lock Funds in Escrow"}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={onConfirmOrder}
                fullWidth
                loading={isProcessing}
                iconLeft={<Icon path={ICON_PATHS.check} size="sm" />}
              >
                {isProcessing ? "Reserving Funds..." : "Confirm Order"}
              </Button>
            )}

            <Button
              type="button"
              onClick={onCancelOrder}
              disabled={isProcessing}
              variant="secondary"
              size="sm"
              fullWidth
              iconLeft={<Icon path={ICON_PATHS.close} size="sm" className="w-3.5 h-3.5 text-text-secondary/70" />}
              className="text-text-secondary hover:text-danger"
            >
              Cancel Order
            </Button>
          </div>
        </div>
      )}

      {status === "FUNDS_RESERVED" && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-background border border-border-light space-y-2">
            <p className="text-body text-text-primary">
              Funds are reserved in your account. Initialize the smart contract to securely lock payment until project delivery.
            </p>
            {formattedAmount && (
              <div className="pt-2 border-t border-border-light flex items-center justify-between text-xs">
                <span className="text-text-secondary font-medium">Escrow Value:</span>
                <span className="font-mono font-bold text-primary">{formattedAmount}</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <Button
              type="button"
              onClick={onStartSecurePayment}
              fullWidth
              loading={isProcessing}
              iconLeft={<Icon path={ICON_PATHS.lock} size="sm" />}
            >
              {isProcessing ? "Setting Up Escrow..." : "Start Secure Payment"}
            </Button>

            <Button
              type="button"
              onClick={onCancelOrder}
              disabled={isProcessing}
              variant="secondary"
              size="sm"
              fullWidth
              iconLeft={<Icon path={ICON_PATHS.close} size="sm" className="w-3.5 h-3.5 text-text-secondary/70" />}
              className="text-text-secondary hover:text-danger"
            >
              Cancel Order
            </Button>
          </div>
        </div>
      )}

      {status === "ESCROW_CREATING" && (
        <div className="space-y-3">
          <div className="p-5 rounded-xl bg-background border border-border-light flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
              <LoadingSpinner size="sm" />
            </div>
            <div>
              <p className="text-body font-bold text-text-primary">Creating Escrow Contract...</p>
              <p className="text-body text-text-primary mt-0.5">
                {isExternalWallet
                  ? "If your wallet did not ask you to sign, or you closed it, try again."
                  : "Please wait while the blockchain contract is prepared."}
              </p>
            </div>
          </div>
          {/* The backend discards the unsigned attempt and starts a fresh one, so retrying is safe. */}
          {isExternalWallet && (
            <Button
              type="button"
              onClick={onStartSecurePayment}
              fullWidth
              loading={isProcessing}
              iconLeft={<Icon path={ICON_PATHS.lock} size="sm" />}
            >
              {isProcessing ? "Processing..." : "Try again"}
            </Button>
          )}
        </div>
      )}

      {status === "ESCROW_FUNDING" && (
        isExternalWallet ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-background border border-border-light space-y-2">
              <p className="text-body text-text-primary">
                The escrow contract is ready. Sign the transaction with your wallet to lock funds and begin work.
              </p>
            </div>
            <Button
              type="button"
              onClick={onSignFundEscrow}
              fullWidth
              loading={isProcessing}
              iconLeft={<Icon path={ICON_PATHS.lock} size="sm" />}
            >
              {isProcessing ? "Processing..." : "Sign Fund Transaction"}
            </Button>
          </div>
        ) : (
          <div className="p-5 rounded-xl bg-background border border-border-light flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
              <LoadingSpinner size="sm" />
            </div>
            <div>
              <p className="text-body font-bold text-text-primary">Funding Escrow...</p>
              <p className="text-body text-text-primary mt-0.5">Moving the payment from your wallet into the escrow contract.</p>
            </div>
          </div>
        )
      )}

      {(status === "IN_PROGRESS" || status === "DELIVERED") && (
        <div className="space-y-4">
          <OrderStatusCallout
            tone={isDelivered ? "warning" : "success"}
            iconPath={isDelivered ? ICON_PATHS.alertCircle : ICON_PATHS.check}
            title={isDelivered ? "Deliverables Ready for Review" : "Payment Secured in Escrow"}
            description={
              isDelivered
                ? "The freelancer has marked work as completed. Please inspect all files and deliverables before releasing payment."
                : releaseWaitsForDelivery
                  ? "Funds are safely protected in escrow. You can release them once the freelancer marks the work as delivered."
                  : "Funds are safely protected in escrow. The freelancer is currently working on your order."
            }
          />

          {isDelivered ? (
            /* Delivered: releasing is the expected outcome; a refund is no
               longer a one-click action because the specialist did the work
               and gets to respond through a dispute. */
            <div className="p-4 rounded-xl bg-background border border-border-light space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                Order Review Actions
              </h3>
              <Button
                type="button"
                onClick={onRequestRelease}
                fullWidth
                iconLeft={<Icon path={ICON_PATHS.check} size="sm" />}
              >
                Release Funds{formattedAmount ? ` · ${formattedAmount}` : ""}
              </Button>
              <Button
                type="button"
                onClick={onRequestDispute}
                variant="secondary"
                size="sm"
                fullWidth
                iconLeft={<Icon path={ICON_PATHS.flag} size="sm" />}
                className="text-text-secondary hover:text-danger-hover"
              >
                Open Dispute
              </Button>
              <p className="text-body text-text-primary">
                Not satisfied with the delivery? Refunds on delivered work are decided through a
                dispute, so the freelancer can respond before any funds move.
              </p>
            </div>
          ) : (
            /* Still in progress: nothing has been delivered, so a refund is a
               quick, low-friction way out — unless a milestone was already
               completed, in which case the backend routes it to a dispute too. */
            <div className="p-4 rounded-xl bg-background border border-border-light space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                Order Actions
              </h3>
              {releaseWaitsForDelivery && (
                <div
                  role="status"
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-surface border border-dashed border-border-light"
                >
                  <div className="w-8 h-8 rounded-lg bg-background text-text-secondary flex items-center justify-center flex-shrink-0">
                    <Icon path={ICON_PATHS.lock} size="sm" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-body font-bold text-text-primary">Release unlocks after delivery</p>
                    <p className="text-body text-text-primary">
                      The freelancer still has to mark the work as delivered. Once they do, you can review it and release the payment.
                    </p>
                  </div>
                </div>
              )}
              <div
                className={cn(
                  "grid gap-2",
                  (releaseWaitsForDelivery ? 0 : 1) + 1 + (refundGoesThroughDispute ? 0 : 1) === 3
                    ? "grid-cols-3"
                    : (releaseWaitsForDelivery ? 0 : 1) + 1 + (refundGoesThroughDispute ? 0 : 1) === 2
                      ? "grid-cols-2"
                      : "grid-cols-1"
                )}
              >
                {!releaseWaitsForDelivery && (
                  <Button
                    type="button"
                    onClick={onRequestRelease}
                    variant="secondary"
                    size="sm"
                    iconLeft={<Icon path={ICON_PATHS.check} size="sm" className="text-success-fg" />}
                    className="flex-col gap-1.5 px-3 py-3 text-[12px] text-success-fg hover:text-success-fg"
                  >
                    Release Funds
                  </Button>
                )}
                {!refundGoesThroughDispute && (
                  <Button
                    type="button"
                    onClick={onRequestRefund}
                    variant="secondary"
                    size="sm"
                    iconLeft={<Icon path={ICON_PATHS.currency} size="sm" className="text-warning-fg" />}
                    className="flex-col gap-1.5 px-3 py-3 text-[12px] text-warning-fg hover:text-warning-fg"
                  >
                    Request Refund
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={onRequestDispute}
                  variant="secondary"
                  size="sm"
                  iconLeft={<Icon path={ICON_PATHS.flag} size="sm" className="text-danger" />}
                  className="flex-col gap-1.5 px-3 py-3 text-[12px] text-danger hover:text-danger-hover"
                >
                  Open Dispute
                </Button>
              </div>
              {refundGoesThroughDispute && (
                <p className="text-body text-text-primary">
                  A milestone has already been completed, so a refund is decided through a dispute
                  rather than returned in full automatically.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {(status === "CANCELLED" || status === "EXPIRED") && (
        <div className="p-4 rounded-xl bg-background border border-border-light text-center">
          <p className="text-xs font-semibold text-text-secondary">
            {status === "CANCELLED" ? "This order was cancelled." : "This order expired before it was paid."}
          </p>
        </div>
      )}

      {["COMPLETED", "RELEASED", "REFUNDED", "CLOSED"].includes(status) && (
        <div className="p-4 rounded-xl bg-background border border-border-light text-center">
          <p className="text-xs font-semibold text-text-secondary">
            This order has been completed and settled.
          </p>
        </div>
      )}
    </Card>
  );
}
