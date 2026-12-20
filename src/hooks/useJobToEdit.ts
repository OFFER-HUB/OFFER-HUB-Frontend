"use client";

import { useCallback, useEffect, useState } from "react";
import { isJobLocked } from "@/hooks/useJobForm";
import { getOfferApplications } from "@/lib/api/applications";
import type { FormApiError } from "@/lib/api/form-error";
import { getOfferById, type Offer } from "@/lib/api/offers";
import { useAuthStore } from "@/stores/auth-store";

export interface JobToEdit {
  offer: Offer | null;
  /** The order of the chosen proposal. Only for a locked job. */
  orderId: string | null;
  isLoading: boolean;
  /** The job does not exist, or is not the signed-in user's. */
  isNotFound: boolean;
  retry: () => void;
}

const HIRED = new Set(["CHOSEN", "HIRED", "ACCEPTED"]);

async function findOrderId(token: string, offerId: string): Promise<string | null> {
  try {
    const applications = await getOfferApplications(token, offerId);
    return applications.find(({ status, orderId }) => HIRED.has(status) && orderId)?.orderId ?? null;
  } catch (cause) {
    // Only the link to the order is missing without it
    console.error("Failed to find the order of the job:", cause);
    return null;
  }
}

export function useJobToEdit(offerId: string): JobToEdit {
  const token = useAuthStore((state) => state.token);
  const userId = useAuthStore((state) => state.user?.id);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Omit<JobToEdit, "retry">>({
    offer: null,
    orderId: null,
    isLoading: true,
    isNotFound: false,
  });

  useEffect(() => {
    // No token yet means the store has not loaded, so it keeps loading
    if (!token) return;
    let isActive = true;

    async function load(authToken: string): Promise<void> {
      try {
        const offer = await getOfferById(authToken, offerId);
        const orderId = isJobLocked(offer) ? await findOrderId(authToken, offerId) : null;
        // The API shows any job to anybody, but only the owner can change it
        const isNotFound = userId !== undefined && offer.userId !== userId;
        if (isActive) setState({ offer, orderId, isLoading: false, isNotFound });
      } catch (cause) {
        const { status } = cause as FormApiError;
        const isNotFound = status === 403 || status === 404;
        if (isActive) setState({ offer: null, orderId: null, isLoading: false, isNotFound });
      }
    }

    void load(token);
    return () => {
      isActive = false;
    };
  }, [attempt, offerId, token, userId]);

  const retry = useCallback((): void => {
    setState((current) => ({ ...current, isLoading: true }));
    setAttempt((current) => current + 1);
  }, []);

  return { ...state, retry };
}
