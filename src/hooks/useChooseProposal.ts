"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CHOOSE_ERROR } from "@/constants/proposals-copy";
import { chooseApplication } from "@/lib/api/applications";
import { orderRoute } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";
import type { ApplicationApiError } from "@/types/application.types";

export interface UseChooseProposalReturn {
  choose: (applicationId: string) => Promise<void>;
  /** Stays true after a success, until the order page replaces this one. */
  isChoosing: boolean;
  error: string | null;
  reset: () => void;
  /**
   * Set when the order was created without the job's milestones because the
   * proposal asks for another amount (`milestonesDropped`). The page stays so
   * the client reads it, then `openOrder` goes on.
   */
  droppedOrderId: string | null;
  openOrder: () => void;
}

function toMessage({ status, code }: ApplicationApiError): string {
  if (code === "OFFER_NOT_OPEN") return CHOOSE_ERROR.jobNotOpen;
  if (code === "INVALID_STATE" || status === 404) return CHOOSE_ERROR.proposalGone;
  if (status === 403) return CHOOSE_ERROR.forbidden;
  return CHOOSE_ERROR.generic;
}

/**
 * Chooses a proposal and opens the new order. `onStale` runs when the job or
 * the proposal changed since the page loaded, so the page can load it again.
 */
export function useChooseProposal(onStale?: () => void): UseChooseProposalReturn {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const [isChoosing, setIsChoosing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [droppedOrderId, setDroppedOrderId] = useState<string | null>(null);
  const inFlight = useRef(false);
  // A retry sends the same key, so a lost answer can't create a second order
  const attempt = useRef<{ applicationId: string; key: string } | null>(null);

  const choose = useCallback(
    async (applicationId: string): Promise<void> => {
      if (!token || inFlight.current) return;
      inFlight.current = true;
      setIsChoosing(true);
      setError(null);
      if (attempt.current?.applicationId !== applicationId) {
        attempt.current = { applicationId, key: crypto.randomUUID() };
      }

      try {
        const { order, milestonesDropped } = await chooseApplication(token, applicationId, attempt.current.key);
        attempt.current = null;
        if (milestonesDropped) setDroppedOrderId(order.id);
        else router.push(orderRoute(order.id));
      } catch (err) {
        const apiError = err as ApplicationApiError;
        console.error("Failed to choose the proposal:", err);
        setError(toMessage(apiError));
        setIsChoosing(false);
        inFlight.current = false;
        if (apiError.code === "OFFER_NOT_OPEN" || apiError.code === "INVALID_STATE") onStale?.();
      }
    },
    [token, router, onStale]
  );

  const reset = useCallback(() => setError(null), []);
  const openOrder = useCallback(() => {
    if (droppedOrderId) router.push(orderRoute(droppedOrderId));
  }, [droppedOrderId, router]);

  return { choose, isChoosing, error, reset, droppedOrderId, openOrder };
}
