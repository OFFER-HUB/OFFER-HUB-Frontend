"use client";

import { useCallback, useEffect, useState } from "react";
import { cancelDispute, getDisputeById } from "@/lib/api/disputes";
import { useAuthStore } from "@/stores/auth-store";
import { useModeStore, type UserMode } from "@/stores/mode-store";
import type { Dispute } from "@/types/dispute.types";

interface UseDisputeDetailOptions {
  disputeId: string;
  /** Mode the app shell should display while this dispute is open. */
  mode: UserMode;
}

export interface UseDisputeDetailResult {
  dispute: Dispute | null;
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
  cancel: () => Promise<void>;
  isCancelling: boolean;
}

/**
 * Loads one dispute and exposes the actions both detail pages share.
 *
 * Shared by `/app/disputes/[id]` (client) and `/app/freelancer/disputes/[id]`
 * (freelancer) — the two pages used to duplicate the fetch, the loading flags
 * and the cancel call.
 */
export function useDisputeDetail({
  disputeId,
  mode,
}: UseDisputeDetailOptions): UseDisputeDetailResult {
  const setMode = useModeStore((state) => state.setMode);
  const token = useAuthStore((state) => state.token);
  const userId = useAuthStore((state) => state.user?.id);

  const [mounted, setMounted] = useState(false);
  const [dispute, setDispute] = useState<Dispute | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMode(mode);
  }, [setMode, mode]);

  useEffect(() => {
    if (!mounted) return;

    let cancelled = false;

    async function fetchDispute(): Promise<void> {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getDisputeById(token, disputeId, userId);
        if (!cancelled) setDispute(data);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load dispute");
        setDispute(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void fetchDispute();

    return () => {
      cancelled = true;
    };
  }, [mounted, token, disputeId, refreshKey, userId]);

  const refresh = useCallback((): void => {
    setRefreshKey((key) => key + 1);
  }, []);

  const cancel = useCallback(async (): Promise<void> => {
    if (!token || !dispute) return;

    setIsCancelling(true);
    try {
      const updated = await cancelDispute(token, dispute.id, userId);
      setDispute(updated);
    } catch (err) {
      console.error("Failed to cancel dispute:", err);
    } finally {
      setIsCancelling(false);
    }
  }, [dispute, token, userId]);

  return { dispute, isLoading, error, refresh, cancel, isCancelling };
}
