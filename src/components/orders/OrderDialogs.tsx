"use client";

import { OpenDisputeModal } from "@/components/orders/OpenDisputeModal";
import { OrderReviewPromptModal } from "@/components/orders/OrderReviewPromptModal";
import { RefundModal } from "@/components/orders/RefundModal";
import { ReleaseFundsModal } from "@/components/orders/ReleaseFundsModal";
import { EscrowSigningModal } from "@/components/escrow/EscrowSigningModal";
import { WalletConnectModal } from "@/components/wallet/WalletConnectModal";
import { useWalletKit } from "@/hooks/use-wallet-kit";
import { currentWalletName } from "@/hooks/useEscrowSigningAction";
import type { useOrderActions } from "@/hooks/useOrderActions";
import type { UseOrderModalsResult } from "@/hooks/useOrderModals";
import type { UseOrderRolesResult } from "@/hooks/useOrderRoles";
import type { Order } from "@/types/order.types";

interface OrderDialogsProps {
  order: Order;
  roles: UseOrderRolesResult;
  modals: UseOrderModalsResult;
  actions: ReturnType<typeof useOrderActions>;
}

/** Every dialog of the order page: release, dispute, refund, signing, wallet and review. */
export function OrderDialogs({ order, roles, modals, actions }: OrderDialogsProps): React.JSX.Element {
  const { address: liveWalletAddress } = useWalletKit();
  const activeWalletConnectGuard = actions.createSigning.isWalletConnectOpen
    ? actions.createSigning
    : actions.fundSigning.isWalletConnectOpen
      ? actions.fundSigning
      : actions.completeSigning.isWalletConnectOpen
        ? actions.completeSigning
        : actions.releaseSigning.isWalletConnectOpen
          ? actions.releaseSigning
          : actions.disputeSigning.isWalletConnectOpen
            ? actions.disputeSigning
            : actions.refundSigning.isWalletConnectOpen
              ? actions.refundSigning
              : null;

  return (
    <>
      <ReleaseFundsModal
        isOpen={modals.isReleaseModalOpen && !actions.releaseSigning.isSigningModalOpen}
        amount={order.amount}
        isProcessing={actions.isProcessing}
        error={actions.releaseSigning.inlineError}
        isEarlyRelease={!roles.isWorkCompleted}
        onCancel={modals.closeReleaseModal}
        onConfirm={actions.handleReleaseFunds}
      />

      <OpenDisputeModal
        isOpen={modals.isDisputeModalOpen && !actions.disputeSigning.isSigningModalOpen}
        orderTitle={order.title}
        orderAmount={order.amount}
        onClose={modals.closeDisputeModal}
        onSubmit={actions.handleOpenDispute}
      />

      <RefundModal
        isOpen={modals.isRefundModalOpen && !actions.refundSigning.isSigningModalOpen}
        amount={order.amount}
        milestones={order.milestones}
        isProcessing={actions.isProcessing}
        error={actions.refundSigning.inlineError}
        onCancel={modals.closeRefundModal}
        onConfirm={actions.handleRequestRefund}
      />

      <EscrowSigningModal
        isOpen={actions.createSigning.isSigningModalOpen}
        state={actions.createSigning.signingState}
        error={actions.createSigning.signingError}
        transactionHash={actions.createSigning.transactionHash}
        walletName={currentWalletName()}
        operation="create"
        step={actions.createSigning.currentStep}
        onRetry={() => void actions.handleCreateEscrow()}
        onChangeWallet={actions.createSigning.changeWallet}
        onClose={actions.createSigning.dismissSigningModal}
      />

      <EscrowSigningModal
        isOpen={actions.fundSigning.isSigningModalOpen}
        state={actions.fundSigning.signingState}
        error={actions.fundSigning.signingError}
        transactionHash={actions.fundSigning.transactionHash}
        walletName={currentWalletName()}
        operation="fund"
        step={actions.fundSigning.currentStep}
        onRetry={() => void actions.handleFundEscrow()}
        onChangeWallet={actions.fundSigning.changeWallet}
        onClose={actions.fundSigning.dismissSigningModal}
      />

      <EscrowSigningModal
        isOpen={actions.releaseSigning.isSigningModalOpen}
        state={actions.releaseSigning.signingState}
        error={actions.releaseSigning.signingError}
        transactionHash={actions.releaseSigning.transactionHash}
        walletName={currentWalletName()}
        operation="release"
        step={actions.releaseSigning.currentStep}
        onRetry={() => void actions.handleReleaseFunds()}
        onClose={() => {
          actions.releaseSigning.dismissSigningModal();
          modals.closeReleaseModal();
        }}
      />

      <EscrowSigningModal
        isOpen={actions.disputeSigning.isSigningModalOpen}
        state={actions.disputeSigning.signingState}
        error={actions.disputeSigning.signingError}
        transactionHash={actions.disputeSigning.transactionHash}
        walletName={currentWalletName()}
        operation="dispute"
        step={actions.disputeSigning.currentStep}
        onRetry={() => void actions.handleOpenDispute("OTHER", "")}
        onClose={() => {
          actions.disputeSigning.dismissSigningModal();
          modals.closeDisputeModal();
        }}
      />

      <EscrowSigningModal
        isOpen={actions.refundSigning.isSigningModalOpen}
        state={actions.refundSigning.signingState}
        error={actions.refundSigning.signingError}
        transactionHash={actions.refundSigning.transactionHash}
        walletName={currentWalletName()}
        operation="refund"
        step={actions.refundSigning.currentStep}
        onRetry={() => void actions.handleRequestRefund("")}
        onClose={() => {
          actions.refundSigning.dismissSigningModal();
          modals.closeRefundModal();
        }}
      />

      <EscrowSigningModal
        isOpen={actions.completeSigning.isSigningModalOpen}
        state={actions.completeSigning.signingState}
        error={actions.completeSigning.signingError}
        transactionHash={actions.completeSigning.transactionHash}
        walletName={currentWalletName()}
        operation="release"
        step={actions.completeSigning.currentStep}
        onRetry={() => void actions.handleMarkCompleted()}
        onClose={actions.completeSigning.dismissSigningModal}
      />

      <WalletConnectModal
        isOpen={activeWalletConnectGuard !== null}
        onClose={() => activeWalletConnectGuard?.closeWalletConnect()}
        onConnected={() => activeWalletConnectGuard?.onWalletConnected()}
        liveAddress={liveWalletAddress}
      />

      <OrderReviewPromptModal
        isOpen={modals.isReviewModalOpen}
        order={order}
        onClose={modals.dismissReviewModal}
        onSkip={modals.dismissReviewModal}
        onSubmit={actions.handleSubmitReview}
      />
    </>
  );
}
