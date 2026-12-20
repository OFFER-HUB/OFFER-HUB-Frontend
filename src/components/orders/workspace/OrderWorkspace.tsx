"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { resolveOrderStep } from "@/constants/order-steps";
import { ROLE_LABEL } from "@/constants/glossary";
import { BuyerActionPanel } from "@/components/orders/BuyerActionPanel";
import { MilestonePaymentStatusCard } from "@/components/orders/MilestonePaymentStatusCard";
import { OrderDeliverablesCard } from "@/components/orders/OrderDeliverablesCard";
import { OrderDescriptionCard } from "@/components/orders/OrderDescriptionCard";
import { OrderDialogs } from "@/components/orders/OrderDialogs";
import { OrderNotFoundCard } from "@/components/orders/OrderNotFoundCard";
import { OrderProgressStepper } from "@/components/orders/OrderProgressStepper";
import { OrderReviewSection } from "@/components/orders/OrderReviewSection";
import { OrderStatusBanner } from "@/components/orders/OrderStatusBanner";
import { SellerStatusPanel } from "@/components/orders/SellerStatusPanel";
import { PayoutStatusCard } from "@/components/payout/PayoutStatusCard";
import { ErrorState } from "@/components/ui/ErrorState";
import { WorkspaceLayout } from "@/components/workspace";
import { useCountdown } from "@/hooks/useCountdown";
import { useOrderActions } from "@/hooks/useOrderActions";
import { useOrderData } from "@/hooks/useOrderData";
import { useOrderModals } from "@/hooks/useOrderModals";
import { useOrderRoles } from "@/hooks/useOrderRoles";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { resolveNextStep, type ViewerRole } from "@/lib/orders/next-step";
import { useAuthStore } from "@/stores/auth-store";
import { OrderActionBanner, type OrderActionHandlers } from "./OrderActionBanner";
import { OrderAsideSummary } from "./OrderAsideSummary";
import { OrderDeadlineCard } from "./OrderDeadlineCard";
import { OrderMoneyCard } from "./OrderMoneyCard";
import { OrderPersonCard } from "./OrderPersonCard";
import { OrderWorkspaceHeader } from "./OrderWorkspaceHeader";
import { OrderWorkspaceSkeleton } from "./OrderWorkspaceSkeleton";

const PAYOUT_ANCHOR = "order-payout";

/** The order page on the Workspace template. */
export function OrderWorkspace({ orderId }: { orderId: string }): React.JSX.Element {
  const router = useRouter();
  const data = useOrderData(orderId);
  const { order, review, isLoading, isReviewLoading, loadError, dismissLoadError, refetch } = data;

  const roles = useOrderRoles({ order, review, isReviewLoading });
  const modals = useOrderModals({ shouldPromptForReview: roles.canLeaveReview });
  const actions = useOrderActions({
    orderId,
    order,
    review,
    isBuyer: roles.isBuyer,
    onOrderChange: data.setOrder,
    onReviewChange: data.setReview,
    refetchOrder: refetch,
    onFundsReleased: modals.closeReleaseModal,
    onRefundRequested: modals.closeRefundModal,
    onReviewSubmitted: modals.holdReviewModalOpen,
  });
  const isExternalWallet = useAuthStore((s) => s.user?.wallet?.type === "EXTERNAL") && roles.isBuyer;

  const viewer: ViewerRole | null = roles.isBuyer ? "buyer" : roles.isSeller ? "seller" : null;
  const step = order ? resolveNextStep(order, viewer) : null;

  // The timer that moves the order runs on the API, so ask once when a deadline passes
  const { isPast } = useCountdown(step?.deadlineAt);
  const askedFor = useRef<string | null>(null);
  const passedDeadline = isPast ? step?.deadlineAt : null;
  useEffect(() => {
    if (!passedDeadline || askedFor.current === passedDeadline) return;
    askedFor.current = passedDeadline;
    // The 15 s poll of useOrderData tries again
    refetch().catch(() => {});
  }, [passedDeadline, refetch]);

  if (isLoading) return <OrderWorkspaceSkeleton />;
  if (!order || !step) {
    if (data.isNotFound || !loadError) return <OrderNotFoundCard />;
    return (
      <ErrorState
        variant="card"
        title="We couldn't load this order."
        message="Check your connection and try again."
        retryLabel="Retry"
        onRetry={() => void refetch().then(dismissLoadError, () => {})}
      />
    );
  }

  const counterpartRole = roles.isBuyer ? ROLE_LABEL.seller : ROLE_LABEL.buyer;
  const counterpartName = getMarketplaceUserDisplayName(
    roles.counterparty,
    roles.isBuyer ? "the freelancer" : "the client"
  );
  const disputeId = order.dispute?.id;

  const handlers: OrderActionHandlers = {
    PAY:
      order.status === "ORDER_CREATED" && !isExternalWallet
        ? () => void actions.handleReserveFunds()
        : () => void actions.handleCreateEscrow(),
    FINISH_FUNDING:
      order.status === "ESCROW_FUNDING"
        ? () => void actions.handleFundEscrow()
        : () => void actions.handleCreateEscrow(),
    DELIVER: () => void actions.handleMarkCompleted(),
    REVIEW_DELIVERY: modals.openReleaseModal,
    REQUEST_LATE_REFUND: modals.openRefundModal,
    RESPOND_DISPUTE: disputeId
      ? () => router.push(`${roles.isSeller ? "/app/freelancer/disputes" : "/app/disputes"}/${disputeId}`)
      : undefined,
    SIGN_PAYOUT: () => document.getElementById(PAYOUT_ANCHOR)?.scrollIntoView({ block: "center" }),
  };

  return (
    <>
      <WorkspaceLayout
        header={<OrderWorkspaceHeader order={order} viewer={viewer} counterpartName={counterpartName} />}
        actionBanner={
          <>
            <OrderStatusBanner tone="error" message={loadError} onDismiss={dismissLoadError} />
            <OrderStatusBanner tone="error" message={actions.error} onDismiss={actions.dismissError} />
            <OrderStatusBanner tone="success" message={actions.success} onDismiss={actions.dismissSuccess} />
            <OrderActionBanner
              order={order}
              viewer={viewer}
              counterpartName={counterpartName}
              handlers={handlers}
              isProcessing={actions.isProcessing}
            />
          </>
        }
        asideSummary={<OrderAsideSummary order={order} step={step} />}
        progress={<OrderProgressStepper currentStep={resolveOrderStep(order.status).step} />}
        main={
          <div className="space-y-6">
            <OrderDescriptionCard description={order.description} />
            <OrderDeliverablesCard
              orderId={order.id}
              orderStatus={order.status}
              metadata={order.metadata}
              isBuyer={roles.isBuyer}
              isSeller={roles.isSeller}
              isReleased={order.escrow?.status === "RELEASED" || Boolean(order.escrow?.releasedAt)}
              onOrderUpdated={data.setOrder}
            />
            {order.milestones && <MilestonePaymentStatusCard milestones={order.milestones} />}
            {roles.isReviewSectionVisible && (
              <OrderReviewSection
                review={review}
                isLoading={isReviewLoading}
                canLeaveReview={roles.canLeaveReview}
                canRespondToReview={roles.canRespondToReview}
                onLeaveReview={modals.openReviewModal}
                onSubmitResponse={actions.handleSubmitReviewResponse}
              />
            )}
          </div>
        }
        aside={
          <div className="space-y-6">
            <OrderMoneyCard order={order} viewer={viewer} />
            {/* Below 820px the summary under the banner shows it */}
            {step.deadlineAt && (
              <div className="hidden workspace:block">
                <OrderDeadlineCard step={step} />
              </div>
            )}
            {roles.isBuyer && (
              <BuyerActionPanel
                status={order.status}
                amount={order.amount}
                isWorkCompleted={roles.isWorkCompleted}
                refundRequiresDispute={roles.refundRequiresDispute}
                isProcessing={actions.isProcessing}
                isExternalWallet={isExternalWallet}
                onConfirmOrder={actions.handleReserveFunds}
                onCancelOrder={actions.handleCancel}
                onStartSecurePayment={actions.handleCreateEscrow}
                onSignFundEscrow={actions.handleFundEscrow}
                onRequestRelease={modals.openReleaseModal}
                onRequestDispute={modals.openDisputeModal}
                onRequestRefund={modals.openRefundModal}
              />
            )}
            {roles.isSeller && (
              <SellerStatusPanel
                status={order.status}
                escrowStatus={order.escrow?.status}
                isWorkCompleted={roles.isWorkCompleted}
                isProcessing={actions.isProcessing}
                onMarkCompleted={actions.handleMarkCompleted}
                onRequestDispute={modals.openDisputeModal}
              />
            )}
            {roles.isSeller && roles.isPayoutExpected && (
              <div id={PAYOUT_ANCHOR}>
                <PayoutStatusCard orderId={order.id} />
              </div>
            )}
            <OrderPersonCard role={counterpartRole} person={roles.counterparty} />
            <Link
              href="/help"
              className="inline-flex min-h-11 items-center text-body font-semibold text-primary hover:underline"
            >
              Get help
            </Link>
          </div>
        }
      />
      <OrderDialogs order={order} roles={roles} modals={modals} actions={actions} />
    </>
  );
}
