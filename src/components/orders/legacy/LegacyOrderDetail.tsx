"use client";

import { resolveOrderStep } from "@/constants/order-steps";
import { useOrderActions } from "@/hooks/useOrderActions";
import { useOrderData } from "@/hooks/useOrderData";
import { useOrderModals } from "@/hooks/useOrderModals";
import { useOrderRoles } from "@/hooks/useOrderRoles";
import { ButtonLink } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { BuyerActionPanel } from "@/components/orders/BuyerActionPanel";
import { EscrowDetailsCard } from "@/components/orders/EscrowDetailsCard";
import { OrderDescriptionCard } from "@/components/orders/OrderDescriptionCard";
import { OrderFinancialSummary } from "@/components/orders/OrderFinancialSummary";
import { OrderDeliverablesCard } from "@/components/orders/OrderDeliverablesCard";
import { MilestonePaymentStatusCard } from "@/components/orders/MilestonePaymentStatusCard";
import { OrderDetailLoading } from "@/components/orders/OrderDetailLoading";
import { OrderDialogs } from "@/components/orders/OrderDialogs";
import { OrderNotFoundCard } from "@/components/orders/OrderNotFoundCard";
import { OrderParticipantCard } from "@/components/orders/OrderParticipantCard";
import { OrderProgressStepper } from "@/components/orders/OrderProgressStepper";
import { OrderReviewSection } from "@/components/orders/OrderReviewSection";
import { OrderStatusBanner } from "@/components/orders/OrderStatusBanner";
import { OrderSummaryHeader } from "@/components/orders/OrderSummaryHeader";
import { SellerStatusPanel } from "@/components/orders/SellerStatusPanel";
import { PayoutStatusCard } from "@/components/payout/PayoutStatusCard";
import { useAuthStore } from "@/stores/auth-store";
import { ROLE_LABEL } from "@/constants/glossary";

const ORDERS_ROUTE = "/app/orders";

/** The order page shown while `NEXT_PUBLIC_ORDER_WORKSPACE` is off. The new one is `OrderWorkspace`. */
export function LegacyOrderDetail({ orderId }: { orderId: string }): React.JSX.Element {
  const {
    order,
    review,
    isLoading,
    isReviewLoading,
    loadError,
    dismissLoadError,
    setOrder,
    setReview,
    refetch,
    isRefetching,
  } = useOrderData(orderId);

  const roles = useOrderRoles({ order, review, isReviewLoading });
  const modals = useOrderModals({ shouldPromptForReview: roles.canLeaveReview });

  const actions = useOrderActions({
    orderId,
    order,
    review,
    isBuyer: roles.isBuyer,
    onOrderChange: setOrder,
    onReviewChange: setReview,
    refetchOrder: refetch,
    onFundsReleased: modals.closeReleaseModal,
    onRefundRequested: modals.closeRefundModal,
    onReviewSubmitted: modals.holdReviewModalOpen,
  });

  const currentUserWallet = useAuthStore((s) => s.user?.wallet);
  const isExternalWallet = roles.isBuyer && currentUserWallet?.type === "EXTERNAL";

  if (isLoading) return <OrderDetailLoading />;
  if (!order) return <OrderNotFoundCard />;

  const step = resolveOrderStep(order.status);

  return (
    <div className="max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Bar: Navigation & Breadcrumbs */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-2">
          <ButtonLink
            href={ORDERS_ROUTE}
            variant="secondary"
            size="sm"
            iconLeft={<Icon path={ICON_PATHS.chevronLeft} size="sm" />}
            className="text-text-secondary hover:text-text-primary"
          >
            All Orders
          </ButtonLink>
          <div className="hidden sm:flex items-center gap-2 text-xs text-text-secondary pl-2">
            <span>/</span>
            <span className="truncate max-w-[280px]">{order.title}</span>
            <span>/</span>
            <span className="font-mono text-text-primary font-medium">#{order.id.slice(-8)}</span>
          </div>
        </div>
      </div>

      {/* Status Notifications / Banners */}
      <OrderStatusBanner tone="error" message={loadError} onDismiss={dismissLoadError} />
      <OrderStatusBanner tone="error" message={actions.error} onDismiss={actions.dismissError} />
      <OrderStatusBanner
        tone="success"
        message={actions.success}
        onDismiss={actions.dismissSuccess}
      />

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Order Documentation & Progress (8 Cols) */}
        <div className="lg:col-span-8 space-y-7">
          <OrderSummaryHeader
            order={order}
            onRefresh={refetch}
            isRefreshing={isRefetching}
          />

          <OrderProgressStepper currentStep={step.step} />

          {/* On mobile screens (< lg), show the compact smart contract card right here above the fold */}
          {order.escrow && (
            <div className="lg:hidden">
              <EscrowDetailsCard
                escrow={order.escrow}
                orderStatus={order.status}
                onNotifySuccess={actions.showSuccess}
                onNotifyError={actions.showError}
              />
            </div>
          )}

          <OrderDescriptionCard description={order.description} />

          <OrderDeliverablesCard
            orderId={order.id}
            orderStatus={order.status}
            metadata={order.metadata}
            isBuyer={roles.isBuyer}
            isSeller={roles.isSeller}
            isReleased={order.escrow?.status === "RELEASED" || Boolean(order.escrow?.releasedAt)}
            onOrderUpdated={setOrder}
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

        {/* Right Column: Action Hub & Counterparty (4 Cols, Sticky) */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
          
          {/* Action Center */}
          {roles.isBuyer && (
            <BuyerActionPanel
              status={order.status}
              amount={order.amount}
              paymentDueAt={order.paymentDueAt}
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
            <PayoutStatusCard orderId={order.id} />
          )}

          {/* Secure Payment Contract (Escrow Details) - Sticky on Desktop */}
          {order.escrow && (
            <div className="hidden lg:block">
              <EscrowDetailsCard
                escrow={order.escrow}
                orderStatus={order.status}
                onNotifySuccess={actions.showSuccess}
                onNotifyError={actions.showError}
              />
            </div>
          )}

          {/* Order Financial & Security Overview */}
          <OrderFinancialSummary order={order} isBuyer={roles.isBuyer} />

          {/* Counterparty Card (Freelancer / Client) */}
          <OrderParticipantCard
            title={roles.isBuyer ? ROLE_LABEL.seller : ROLE_LABEL.buyer}
            participant={roles.counterparty}
          />
        </div>

      </div>

      <OrderDialogs order={order} roles={roles} modals={modals} actions={actions} />
    </div>
  );
}
