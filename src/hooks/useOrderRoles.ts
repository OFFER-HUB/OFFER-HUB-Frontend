"use client";

import { useMemo } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { COMPLETED_ORDER_STATUSES, type Order, type OrderParticipant } from "@/types/order.types";
import type { OrderReview } from "@/types/review.types";

export interface UseOrderRolesParams {
  order: Order | null;
  review: OrderReview | null;
  isReviewLoading: boolean;
}

export interface UseOrderRolesResult {
  /** Signed-in user is the client who placed the order. */
  isBuyer: boolean;
  /** Signed-in user is the freelancer delivering it. */
  isSeller: boolean;
  /** Freelancer has flagged the work as delivered. */
  isWorkCompleted: boolean;
  /**
   * A direct refund would be rejected by the backend (`REFUND_REQUIRES_DISPUTE`):
   * once work is delivered, or any milestone is already completed, the refund
   * has to go through a dispute so the freelancer gets a say.
   */
  refundRequiresDispute: boolean;
  /** Order reached a terminal, paid-out state. */
  isOrderComplete: boolean;
  /**
   * Escrow actually released to the seller — as opposed to a CLOSED order
   * that got there via a refund. `order.status` alone can't tell these
   * apart once it settles on CLOSED, but `escrow.status` keeps RELEASED and
   * REFUNDED distinct forever, so the payout tracker (which only ever
   * applies to a release) reads from there instead of `isOrderComplete`.
   */
  isPayoutExpected: boolean;
  /** The other side of the order, from the signed-in user's point of view. */
  counterparty: OrderParticipant | undefined;
  /** Buyer finished the order and has not reviewed it yet. */
  canLeaveReview: boolean;
  /** Seller was reviewed and has not answered yet. */
  canRespondToReview: boolean;
  /** Whether the review section has anything to show at all. */
  isReviewSectionVisible: boolean;
}

/**
 * Who the signed-in user is on this order, and what that lets them do.
 *
 * Every branch on the page reads from here rather than comparing ids inline, so
 * a permission rule has exactly one definition.
 */
export function useOrderRoles({
  order,
  review,
  isReviewLoading,
}: UseOrderRolesParams): UseOrderRolesResult {
  const user = useAuthStore((state) => state.user);

  return useMemo(() => {
    const isBuyer = Boolean(user?.id) && user?.id === order?.buyerId;
    const isSeller = Boolean(user?.id) && user?.id === order?.sellerId;
    const isWorkCompleted =
      order?.status === "DELIVERED" || order?.metadata?.completedBySeller === true;
    const hasCompletedMilestone = order?.milestones?.some((m) => m.status === "COMPLETED") ?? false;
    const refundRequiresDispute = order?.status === "DELIVERED" || hasCompletedMilestone;
    const isOrderComplete = Boolean(order && COMPLETED_ORDER_STATUSES.has(order.status));
    const isPayoutExpected =
      order?.escrow?.status === "RELEASED" || order?.escrow?.status === "RELEASING";

    const canLeaveReview = isBuyer && isOrderComplete && !review;
    const canRespondToReview = Boolean(
      review && isSeller && user?.id === review.revieweeId && !review.response
    );

    return {
      isBuyer,
      isSeller,
      isWorkCompleted,
      refundRequiresDispute,
      isOrderComplete,
      isPayoutExpected,
      counterparty: isBuyer ? order?.seller : order?.buyer,
      canLeaveReview,
      canRespondToReview,
      isReviewSectionVisible:
        isReviewLoading || Boolean(review) || canLeaveReview || (isSeller && isOrderComplete),
    };
  }, [isReviewLoading, order, review, user?.id]);
}
