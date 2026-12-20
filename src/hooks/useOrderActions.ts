"use client";

import { useCallback, useState } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { cancelOrder } from "@/lib/api/orders";
import { submitOrderReview, submitReviewResponse } from "@/lib/api/reviews";
import { useSigningFlow } from "@/components/signing/SigningFlowProvider";
import {
  ORDER_ACTION_MESSAGES,
  ORDER_REVIEW_GUARDS,
  REVIEWEE_NAME_FALLBACK,
  type OrderActionMessages,
} from "@/constants/order-messages";
import { toSigningError } from "@/lib/signing/errors";
import {
  approveAndRelease,
  lockPayment,
  markDelivered,
  openDisputeFlow,
  refund,
  type DisputeInput,
  type RefundInput,
} from "@/lib/signing/flows";
import type { SigningFlow } from "@/lib/signing/types";
import type { Order } from "@/types/order.types";
import type { OrderReview } from "@/types/review.types";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";

export interface UseOrderActionsParams {
  orderId: string;
  /** Current order, needed by the review actions for their payload. */
  order: Order | null;
  /** Current review, needed to answer it. */
  review: OrderReview | null;
  /** Decides which side signs. */
  isBuyer: boolean;
  /** Called with the updated order returned by every mutation. */
  onOrderChange: (order: Order) => void;
  /** Called with the review created or updated by the review actions. */
  onReviewChange: (review: OrderReview) => void;
  /** Re-reads the order after an action that does not return it. */
  refetchOrder: () => Promise<void>;
  /** Called once a review is submitted, so its modal can stay up to confirm it. */
  onReviewSubmitted?: () => void;
}

export interface UseOrderActionsResult {
  /** True while any banner-reporting action is in flight. Disables the action buttons. */
  isProcessing: boolean;
  error: string | null;
  success: string | null;
  showError: (message: string) => void;
  showSuccess: (message: string) => void;
  dismissError: () => void;
  dismissSuccess: () => void;
  /** Client creates and funds the escrow. Starts at the funding when the contract already exists. */
  handleLockPayment: () => void;
  /** Buyer cancels the order. The page asks for confirmation first. */
  handleCancel: () => Promise<void>;
  /** Client approves the delivery and releases the payment. */
  handleReleaseFunds: () => void;
  /** Freelancer records on the contract that the work is delivered. */
  handleMarkCompleted: () => void;
  /** Either side holds the payment in the contract and opens the dispute. */
  handleOpenDispute: (input: DisputeInput) => void;
  /** Client asks for the payment back, without a dispute. */
  handleRequestRefund: (input: RefundInput) => void;
  /** Buyer submits the order review. Rejects on failure — the modal renders the message. */
  handleSubmitReview: (rating: number, comment: string) => Promise<void>;
  /** Seller answers the review left on them. Rejects on failure. */
  handleSubmitReviewResponse: (content: string) => Promise<void>;
}

function toMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error && cause.message.length > 0 ? cause.message : fallback;
}

/**
 * Every action the order page can trigger, plus the notices they share.
 * On-chain actions open a signing flow, which shows its own errors and Retry.
 */
export function useOrderActions({
  orderId,
  order,
  review,
  isBuyer,
  onOrderChange,
  onReviewChange,
  refetchOrder,
  onReviewSubmitted,
}: UseOrderActionsParams): UseOrderActionsResult {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);

  const { start } = useSigningFlow();

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const showError = useCallback((message: string) => setError(message), []);
  const showSuccess = useCallback((message: string) => setSuccess(message), []);
  const dismissError = useCallback(() => setError(null), []);
  const dismissSuccess = useCallback(() => setSuccess(null), []);

  /**
   * Shared shape of the status transitions: flag as processing, clear the
   * previous error, swap in the order the API returns, report the outcome.
   */
  const runOrderMutation = useCallback(
    async (
      mutate: (authToken: string) => Promise<Order>,
      messages: OrderActionMessages,
      onCompleted?: () => void
    ): Promise<void> => {
      if (!token) return;

      setIsProcessing(true);
      setError(null);

      try {
        const updated = await mutate(token);
        onOrderChange(updated);
        setSuccess(messages.success);
        onCompleted?.();
      } catch (cause) {
        setError(toMessage(cause, messages.failure));
      } finally {
        setIsProcessing(false);
      }
    },
    [onOrderChange, token]
  );

  /** Opens a signing flow of this order. The order is read again at the end, and also when the user stops halfway. */
  const startFlow = useCallback(
    <I,>(flow: SigningFlow<I>, input: I, successMessage: string): void => {
      setError(null);
      const reload = (): void => void refetchOrder().catch(() => {});
      start(flow, {
        orderId,
        callerRole: isBuyer ? "buyer" : "seller",
        input,
        order: order ?? undefined,
        onDone: () => {
          setSuccess(successMessage);
          reload();
        },
        onCancel: reload,
      }).catch((cause: unknown) => setError(toSigningError(cause).message));
    },
    [isBuyer, order, orderId, refetchOrder, start]
  );

  const handleLockPayment = useCallback(
    () => startFlow(lockPayment, undefined, ORDER_ACTION_MESSAGES.lockPayment.success),
    [startFlow]
  );
  const handleReleaseFunds = useCallback(
    () => startFlow(approveAndRelease, undefined, ORDER_ACTION_MESSAGES.releaseFunds.success),
    [startFlow]
  );
  const handleMarkCompleted = useCallback(
    () => startFlow(markDelivered, undefined, ORDER_ACTION_MESSAGES.markCompleted.success),
    [startFlow]
  );
  const handleOpenDispute = useCallback(
    (input: DisputeInput) => startFlow(openDisputeFlow, input, ORDER_ACTION_MESSAGES.openDispute.success),
    [startFlow]
  );
  const handleRequestRefund = useCallback(
    (input: RefundInput) => startFlow(refund, input, ORDER_ACTION_MESSAGES.requestRefund.success),
    [startFlow]
  );

  const handleCancel = useCallback(async (): Promise<void> => {
    await runOrderMutation(
      (authToken) => cancelOrder(authToken, orderId),
      ORDER_ACTION_MESSAGES.cancelOrder
    );
  }, [orderId, runOrderMutation]);

  const handleSubmitReview = useCallback(
    async (rating: number, comment: string): Promise<void> => {
      if (!token || !order || !user) {
        throw new Error(ORDER_REVIEW_GUARDS.signedOut);
      }

      const reviewee = order.seller;

      if (!reviewee?.id) {
        throw new Error(ORDER_REVIEW_GUARDS.unknownReviewee);
      }

      const createdReview = await submitOrderReview(token, {
        orderId: order.id,
        rating,
        comment,
        revieweeId: reviewee.id,
        revieweeName: getMarketplaceUserDisplayName(reviewee, REVIEWEE_NAME_FALLBACK),
        reviewerId: user.id,
        reviewerName: user.username || user.email,
        orderTitle: order.title,
        serviceTitle: order.service?.title,
      });

      onReviewChange(createdReview);
      onReviewSubmitted?.();
      setSuccess(ORDER_ACTION_MESSAGES.submitReview.success);
    },
    [onReviewChange, onReviewSubmitted, order, token, user]
  );

  const handleSubmitReviewResponse = useCallback(
    async (content: string): Promise<void> => {
      if (!token || !review || !order) {
        throw new Error(ORDER_REVIEW_GUARDS.responseUnavailable);
      }

      const response = await submitReviewResponse(token, review.id, order.id, content);

      onReviewChange({ ...review, response });
      setSuccess(ORDER_ACTION_MESSAGES.submitReviewResponse.success);
    },
    [onReviewChange, order, review, token]
  );

  return {
    isProcessing,
    error,
    success,
    showError,
    showSuccess,
    dismissError,
    dismissSuccess,
    handleLockPayment,
    handleCancel,
    handleReleaseFunds,
    handleMarkCompleted,
    handleOpenDispute,
    handleRequestRefund,
    handleSubmitReview,
    handleSubmitReviewResponse,
  };
}
