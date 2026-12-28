"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ORDER_CONFIRM_PROMPTS, ORDER_LOAD_ERRORS } from "@/constants/order-messages";
import type { ActionCode } from "@/constants/order-panels";
import { ROLE_LABEL } from "@/constants/glossary";
import { OrderDialogs } from "@/components/orders/OrderDialogs";
import { OrderMilestonesCard } from "@/components/orders/OrderMilestonesCard";
import { OrderNotFoundCard } from "@/components/orders/OrderNotFoundCard";
import { OrderProgressStepper } from "@/components/orders/OrderProgressStepper";
import { OrderReviewSection } from "@/components/orders/OrderReviewSection";
import { OrderStatusBanner } from "@/components/orders/OrderStatusBanner";
import { OrderTabs } from "@/components/orders/tabs/OrderTabs";
import { PayoutStatusCard } from "@/components/payout/PayoutStatusCard";
import { ErrorState } from "@/components/ui/ErrorState";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { WorkspaceLayout } from "@/components/workspace";
import { useCountdown } from "@/hooks/useCountdown";
import { useOrderActions } from "@/hooks/useOrderActions";
import { useOrderData } from "@/hooks/useOrderData";
import { useMilestoneHandOver } from "@/hooks/useMilestoneHandOver";
import { useOrderLiveUpdates } from "@/hooks/useOrderLiveUpdates";
import { useOrderModals } from "@/hooks/useOrderModals";
import { useOrderRoles } from "@/hooks/useOrderRoles";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { resolveNextStep, type ViewerRole } from "@/lib/orders/next-step";
import { resolveOrderProgress } from "@/lib/orders/progress";
import { useAuthStore } from "@/stores/auth-store";
import { TERMINAL_ORDER_STATUSES } from "@/types/order.types";
import { OrderActionBanner, type OrderActionHandlers } from "./OrderActionBanner";
import { CheckoutActionPanel } from "@/components/checkout/CheckoutActionPanel";
import { toPanelState } from "@/lib/orders/panel-state";
import { OrderActionPanel } from "./OrderActionPanel";
import { OrderAsideSummary } from "./OrderAsideSummary";
import { OrderDeadlineCard } from "./OrderDeadlineCard";
import { OrderMoneyCard } from "./OrderMoneyCard";
import { OrderPersonCard } from "./OrderPersonCard";
import { OrderWorkspaceHeader } from "./OrderWorkspaceHeader";
import { OrderWorkspaceSkeleton } from "./OrderWorkspaceSkeleton";

const PAYOUT_ANCHOR = "order-payout";
const CHECKOUT_ANCHOR = "order-checkout";

/** The order page on the Workspace template. */
export function OrderWorkspace({ orderId }: { orderId: string }): React.JSX.Element {
  const router = useRouter();
  const data = useOrderData(orderId);
  const { order, review, isLoading, isReviewLoading, loadError, dismissLoadError, refetch } = data;
  const liveMode = useOrderLiveUpdates(orderId, {
    onEvent: refetch,
    isEnabled: order !== null && !TERMINAL_ORDER_STATUSES.has(order.status),
  });
  const handOver = useMilestoneHandOver(order);
  const [hasRefreshFailed, setHasRefreshFailed] = useState(false);
  const refresh = (): void => {
    setHasRefreshFailed(false);
    refetch().catch(() => setHasRefreshFailed(true));
  };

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
    onReviewSubmitted: modals.holdReviewModalOpen,
  });
  const needsWallet = useAuthStore((s) => s.user?.wallet?.type !== "EXTERNAL");
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [lastAction, setLastAction] = useState<ActionCode | null>(null);

  const viewer: ViewerRole | null = roles.isBuyer ? "buyer" : roles.isSeller ? "seller" : null;
  const step = order ? resolveNextStep(order, viewer) : null;

  // The timer that moves the order runs on the API, so ask once when a deadline passes
  const { isPast } = useCountdown(step?.deadlineAt);
  const askedFor = useRef<string | null>(null);
  const passedDeadline = isPast ? step?.deadlineAt : null;
  useEffect(() => {
    if (!passedDeadline || askedFor.current === passedDeadline) return;
    askedFor.current = passedDeadline;
    // If it fails, the live updates try again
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

  const progress = <OrderProgressStepper progress={resolveOrderProgress(order)} />;
  // Paying is one screen: what it costs, whether the wallet can pay, and one Pay button
  const isCheckout = roles.isBuyer && !needsWallet && toPanelState(order) === "AWAITING_PAYMENT";
  const ActionPanel = isCheckout ? CheckoutActionPanel : OrderActionPanel;

  const openDispute = disputeId
    ? () => router.push(`${roles.isSeller ? "/app/freelancer/disputes" : "/app/disputes"}/${disputeId}`)
    : undefined;
  const getWallet = (): void => router.push("/app/settings");
  const counterpartyId = roles.counterparty?.id;

  // REQUEST_CHANGES, CLAIM_PAYMENT, WITHDRAW and VIEW_RECEIPT have no flow yet, so the panel leaves them out
  const panelHandlers: Partial<Record<ActionCode, () => void>> = {
    LOCK_PAYMENT: actions.handleLockPayment,
    RETRY_FUNDING: actions.handleLockPayment,
    CANCEL_ORDER: () => setIsCancelOpen(true),
    // Delivering again after changes needs its own flow: the contract takes this signature once
    SUBMIT_DELIVERY:
      order.status === "REVISION_REQUESTED" ? undefined : actions.handleMarkCompleted,
    APPROVE_RELEASE: modals.openReleaseModal,
    REQUEST_REFUND: modals.openRefundModal,
    CANCEL_LATE: modals.openRefundModal,
    OPEN_DISPUTE: modals.openDisputeModal,
    RESPOND_DISPUTE: openDispute,
    MESSAGE: counterpartyId ? () => router.push(`/app/chat?userId=${counterpartyId}`) : undefined,
    LEAVE_REVIEW: roles.canLeaveReview ? modals.openReviewModal : undefined,
    CLAIM_WALLET: getWallet,
  };
  const available = new Set((Object.keys(panelHandlers) as ActionCode[]).filter((code) => panelHandlers[code]));

  const handlers: OrderActionHandlers = {
    // The checkout checks the wallet first, so the banner takes the client there
    PAY: isCheckout
      ? () => document.getElementById(CHECKOUT_ANCHOR)?.scrollIntoView({ behavior: "smooth", block: "start" })
      : actions.handleLockPayment,
    FINISH_FUNDING: actions.handleLockPayment,
    DELIVER: actions.handleMarkCompleted,
    REVIEW_DELIVERY: modals.openReleaseModal,
    REQUEST_LATE_REFUND: modals.openRefundModal,
    RESPOND_DISPUTE: openDispute,
    SIGN_PAYOUT: () => document.getElementById(PAYOUT_ANCHOR)?.scrollIntoView({ block: "center" }),
  };

  return (
    <>
      <WorkspaceLayout
        header={
          <OrderWorkspaceHeader
            order={order}
            viewer={viewer}
            counterpartName={counterpartName}
            liveMode={liveMode}
            lastUpdatedAt={data.lastFetchedAt}
            onRefresh={refresh}
            isRefreshing={data.isRefetching}
          />
        }
        actionBanner={
          <>
            <OrderStatusBanner tone="error" message={loadError} onDismiss={dismissLoadError} />
            <OrderStatusBanner
              tone="error"
              message={hasRefreshFailed ? ORDER_LOAD_ERRORS.refresh : null}
              onDismiss={() => setHasRefreshFailed(false)}
            />
            <OrderStatusBanner tone="error" message={actions.error} onDismiss={actions.dismissError} />
            <OrderStatusBanner tone="success" message={actions.success} onDismiss={actions.dismissSuccess} />
            <OrderStatusBanner tone="success" message={handOver.message} onDismiss={handOver.dismiss} />
            <OrderActionBanner
              order={order}
              viewer={viewer}
              counterpartName={counterpartName}
              handlers={handlers}
              isProcessing={actions.isProcessing}
              onGetWallet={needsWallet ? getWallet : undefined}
            />
          </>
        }
        progress={<div className="hidden workspace:block">{progress}</div>}
        asideSummary={<OrderAsideSummary order={order} step={step} />}
        main={
          <div className="space-y-3 workspace:space-y-6">
            {viewer && (
              <div id={CHECKOUT_ANCHOR} className="scroll-mt-4">
                <ActionPanel
                  order={order}
                  viewer={roles.isBuyer ? "client" : "freelancer"}
                  counterpartName={counterpartName}
                  onAction={(code) => {
                    setLastAction(code);
                    panelHandlers[code]?.();
                  }}
                  available={available}
                  isProcessing={actions.isProcessing}
                  processingAction={lastAction}
                  needsWallet={needsWallet}
                  hasError={actions.error !== null}
                  onRefresh={refresh}
                />
              </div>
            )}
            {/* On a phone, what to do comes first */}
            <div className="workspace:hidden">{progress}</div>
            <OrderMilestonesCard order={order} isSeller={roles.isSeller} />
            <OrderTabs
              order={order}
              isSeller={roles.isSeller}
              names={{
                buyer: getMarketplaceUserDisplayName(order.buyer, ROLE_LABEL.buyer),
                seller: getMarketplaceUserDisplayName(order.seller, ROLE_LABEL.seller),
              }}
              onOrderUpdated={data.setOrder}
              onSubmitDelivery={order.status === "IN_PROGRESS" ? panelHandlers.SUBMIT_DELIVERY : undefined}
            />
            {roles.isReviewSectionVisible && (
              <OrderReviewSection
                review={review}
                orderTitle={order.title}
                serviceTitle={order.service?.title}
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
          <div className="space-y-3 workspace:space-y-6">
            <OrderMoneyCard order={order} viewer={viewer} />
            {/* Below 820px the summary under the banner shows it */}
            {step.deadlineAt && (
              <div className="hidden workspace:block">
                <OrderDeadlineCard step={step} />
              </div>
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
      <ConfirmationModal
        isOpen={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        onConfirm={async () => {
          await actions.handleCancel();
          setIsCancelOpen(false);
        }}
        title="Cancel this order?"
        message={ORDER_CONFIRM_PROMPTS.cancelOrder}
        confirmText="Cancel order"
        cancelText="Keep order"
      />
      <OrderDialogs order={order} roles={roles} modals={modals} actions={actions} />
    </>
  );
}
