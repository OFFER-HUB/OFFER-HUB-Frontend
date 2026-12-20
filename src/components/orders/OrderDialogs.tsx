"use client";

import { OpenDisputeModal } from "@/components/orders/OpenDisputeModal";
import { OrderReviewPromptModal } from "@/components/orders/OrderReviewPromptModal";
import { RefundModal } from "@/components/orders/RefundModal";
import { ReleaseFundsModal } from "@/components/orders/ReleaseFundsModal";
import { useSigningFlow } from "@/components/signing/SigningFlowProvider";
import type { useOrderActions } from "@/hooks/useOrderActions";
import type { UseOrderModalsResult } from "@/hooks/useOrderModals";
import type { UseOrderRolesResult } from "@/hooks/useOrderRoles";
import { openDisputeFlow, refund } from "@/lib/signing/flows";
import type { Order } from "@/types/order.types";

interface OrderDialogsProps {
  order: Order;
  roles: UseOrderRolesResult;
  modals: UseOrderModalsResult;
  actions: ReturnType<typeof useOrderActions>;
}

/** The dialogs of the order page. Release, dispute and refund close when the signing flow opens. */
export function OrderDialogs({ order, roles, modals, actions }: OrderDialogsProps): React.JSX.Element {
  const { getDraft } = useSigningFlow();

  return (
    <>
      <ReleaseFundsModal
        isOpen={modals.isReleaseModalOpen}
        amount={order.amount}
        isEarlyRelease={!roles.isWorkCompleted}
        onCancel={modals.closeReleaseModal}
        onConfirm={() => {
          modals.closeReleaseModal();
          actions.handleReleaseFunds();
        }}
      />

      {modals.isDisputeModalOpen && (
        <OpenDisputeModal
          orderTitle={order.title}
          orderAmount={order.amount}
          draft={getDraft(openDisputeFlow, order.id)}
          onClose={modals.closeDisputeModal}
          onSubmit={(input) => {
            modals.closeDisputeModal();
            actions.handleOpenDispute(input);
          }}
        />
      )}

      <RefundModal
        isOpen={modals.isRefundModalOpen}
        amount={order.amount}
        milestones={order.milestones}
        draftReason={getDraft(refund, order.id)?.reason}
        onCancel={modals.closeRefundModal}
        onConfirm={(reason) => {
          modals.closeRefundModal();
          actions.handleRequestRefund({ reason });
        }}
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
