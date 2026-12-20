"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { getOrderById } from "@/lib/api/orders";
import { getOrderReview } from "@/lib/api/reviews";
import { ORDER_LOAD_ERRORS } from "@/constants/order-messages";
import type { Order } from "@/types/order.types";
import type { OrderReview } from "@/types/review.types";

export interface UseOrderDataResult {
  order: Order | null;
  review: OrderReview | null;
  /** True until the order request settles. Never re-armed by {@link refetch}. */
  isLoading: boolean;
  /** True until the review request settles, tracked apart from the order. */
  isReviewLoading: boolean;
  /** Message from a failed order or review load, or null. */
  loadError: string | null;
  dismissLoadError: () => void;
  /** The order does not exist, or is not the signed-in user's. False when the request failed for another reason. */
  isNotFound: boolean;
  /** Replaces the cached order after a mutation returns the updated record. */
  setOrder: (order: Order) => void;
  /** Replaces the cached review after one is submitted or answered. */
  setReview: (review: OrderReview | null) => void;
  /**
   * Re-reads the order in the background — `isLoading` stays false so the page
   * never falls back to its loading state once it has rendered.
   *
   * Rejects on failure instead of swallowing: the caller that triggered the
   * refresh owns how the failure is surfaced. Never two at once: a call during
   * another one reads the order again after it.
   */
  refetch: () => Promise<void>;
  isRefetching: boolean;
  /** When the order on screen came from the API. */
  lastFetchedAt: Date | null;
}

function toMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error && cause.message.length > 0 ? cause.message : fallback;
}

/**
 * The two reads behind the order detail page: the order itself and the review
 * attached to it.
 *
 * They are kept as separate requests with separate loading flags because the
 * review section renders its own placeholder while the rest of the page is
 * already interactive.
 */
export function useOrderData(orderId: string): UseOrderDataResult {
  const token = useAuthStore((state) => state.token);

  const [order, setOrderState] = useState<Order | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);
  const changes = useRef(0);
  const showOrder = useCallback((data: Order): void => {
    setOrderState(data);
    setLastFetchedAt(new Date());
  }, []);
  const setOrder = useCallback(
    (data: Order): void => {
      changes.current += 1;
      showOrder(data);
    },
    [showOrder]
  );
  const [review, setReview] = useState<OrderReview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReviewLoading, setIsReviewLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isNotFound, setIsNotFound] = useState(false);

  useEffect(() => {
    // No token yet means the auth store has not rehydrated. Staying in the
    // loading state is deliberate — flipping it here would flash "Order Not
    // Found" at every signed-in user on reload.
    if (!token || !orderId) return;

    let isActive = true;

    async function loadOrder(authToken: string): Promise<void> {
      try {
        const data = await getOrderById(authToken, orderId);
        if (!isActive) return;
        showOrder(data);
      } catch (cause) {
        if (!isActive) return;
        const status = (cause as { status?: number }).status;
        setIsNotFound(status === 403 || status === 404);
        setLoadError(toMessage(cause, ORDER_LOAD_ERRORS.order));
      } finally {
        if (isActive) setIsLoading(false);
      }
    }

    void loadOrder(token);

    return () => {
      isActive = false;
    };
  }, [token, orderId, showOrder]);

  useEffect(() => {
    if (!token || !orderId) {
      setIsReviewLoading(false);
      return;
    }

    let isActive = true;

    async function loadReview(authToken: string): Promise<void> {
      setIsReviewLoading(true);

      try {
        const existingReview = await getOrderReview(authToken, orderId);
        if (!isActive) return;
        setReview(existingReview);
      } catch (cause) {
        if (!isActive) return;
        console.error("Failed to fetch review:", cause);
        setLoadError(toMessage(cause, ORDER_LOAD_ERRORS.review));
      } finally {
        if (isActive) setIsReviewLoading(false);
      }
    }

    void loadReview(token);

    return () => {
      isActive = false;
    };
  }, [token, orderId]);

  const [isRefetching, setIsRefetching] = useState(false);
  const inFlight = useRef<Promise<void> | null>(null);
  const queued = useRef<Promise<void> | null>(null);

  const refetch = useCallback((): Promise<void> => {
    if (!token || !orderId) return Promise.resolve();

    async function read(authToken: string): Promise<void> {
      queued.current = null;
      const startedAt = changes.current;
      setIsRefetching(true);
      try {
        const data = await getOrderById(authToken, orderId);
        // An action answered meanwhile with a newer order
        if (startedAt === changes.current) showOrder(data);
      } finally {
        inFlight.current = null;
        setIsRefetching(false);
      }
    }
    const start = (): Promise<void> => (inFlight.current = read(token));

    if (!inFlight.current) return start();
    // What is being read may be older than the change that asks now, so read once more after it
    queued.current ??= inFlight.current.then(start, start);
    return queued.current;
  }, [token, orderId, showOrder]);

  const dismissLoadError = useCallback(() => setLoadError(null), []);

  return {
    order,
    review,
    isLoading,
    isReviewLoading,
    loadError,
    dismissLoadError,
    isNotFound,
    setOrder,
    setReview,
    refetch,
    isRefetching,
    lastFetchedAt,
  };
}
