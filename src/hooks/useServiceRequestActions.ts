"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ANSWER_ERROR, STATUS_PAGE_COPY } from "@/constants/service-requests-copy";
import {
  acceptServiceRequest,
  cancelServiceRequest,
  declineServiceRequest,
  getServiceRequest,
} from "@/lib/api/service-requests";
import { requestStatus } from "@/lib/service-request-status";
import { orderRoute } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";
import type { AcceptServiceRequestPayload, ServiceRequestApiError } from "@/types/service-request.types";

export interface UseServiceRequestActionsResult {
  /** Opens the new order when it works. */
  accept: (id: string, payload: AcceptServiceRequestPayload) => Promise<void>;
  /** True when it worked. */
  decline: (id: string, reason: string) => Promise<boolean>;
  cancel: (id: string) => Promise<boolean>;
  isPending: boolean;
  error: string | null;
  clearError: () => void;
}

/** Accept, decline and cancel. `onChanged` runs when the request is no longer what the page shows. */
export function useServiceRequestActions(onChanged: () => void): UseServiceRequestActionsResult {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  // A retry of the same answer sends the same key, so a lost reply can't create a second order
  const attempt = useRef<{ answer: string; key: string } | null>(null);

  const run = useCallback(async (action: (token: string) => Promise<void>, onError: (e: ServiceRequestApiError) => Promise<string | null> | string): Promise<boolean> => {
    if (!token || inFlight.current) return false;
    inFlight.current = true;
    setIsPending(true);
    setError(null);
    try {
      await action(token);
      return true;
    } catch (cause) {
      console.error("Failed to update the service request:", cause);
      setError(await onError(cause as ServiceRequestApiError));
      return false;
    } finally {
      inFlight.current = false;
      setIsPending(false);
    }
  }, [token]);

  const accept = useCallback(
    async (id: string, payload: AcceptServiceRequestPayload): Promise<void> => {
      const answer = JSON.stringify([id, payload.deliveryDate?.slice(0, 10), payload.confirmPrice]);
      if (attempt.current?.answer !== answer) attempt.current = { answer, key: crypto.randomUUID() };
      const { key } = attempt.current;

      await run(
        async (authToken) => {
          const { order } = await acceptServiceRequest(authToken, id, payload, key);
          router.push(orderRoute(order.id));
        },
        async ({ code }) => {
          // The API did answer, so trying again is a new attempt
          if (code) attempt.current = null;
          if (code === "SERVICE_NOT_AVAILABLE") return ANSWER_ERROR.unavailable;
          if (code === "PRICE_CHANGED") {
            onChanged();
            return ANSWER_ERROR.priceChanged;
          }
          if (code === "REQUEST_EXPIRED") {
            onChanged();
            return ANSWER_ERROR.expired;
          }
          if (code !== "INVALID_STATE" || !token) return ANSWER_ERROR.generic;

          const current = await getServiceRequest(token, id).catch(() => null);
          if (current?.orderId) {
            // Accepted from another tab: that order is the one to open
            router.push(orderRoute(current.orderId));
            return null;
          }
          onChanged();
          const status = current && requestStatus(current);
          if (status === "CANCELLED") return ANSWER_ERROR.cancelled;
          return status === "EXPIRED" ? ANSWER_ERROR.expired : ANSWER_ERROR.answered;
        }
      );
    },
    [onChanged, router, run, token]
  );

  const decline = useCallback(
    (id: string, reason: string): Promise<boolean> =>
      run(
        async (authToken) => {
          await declineServiceRequest(authToken, id, reason);
          onChanged();
        },
        ({ code }) => {
          if (code !== "INVALID_STATE") return ANSWER_ERROR.generic;
          onChanged();
          return ANSWER_ERROR.answered;
        }
      ),
    [onChanged, run]
  );

  const cancel = useCallback(
    (id: string): Promise<boolean> =>
      run(
        async (authToken) => {
          await cancelServiceRequest(authToken, id);
          onChanged();
        },
        ({ code }) => {
          if (code !== "INVALID_STATE") return STATUS_PAGE_COPY.cancelError;
          onChanged();
          return STATUS_PAGE_COPY.alreadyAnswered;
        }
      ),
    [onChanged, run]
  );

  const clearError = useCallback(() => setError(null), []);

  return { accept, decline, cancel, isPending, error, clearError };
}
