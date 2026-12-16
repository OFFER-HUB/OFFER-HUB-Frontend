"use client";

import { useCallback, useEffect, useState } from "react";
import { listDisputes } from "@/lib/api/disputes";
import type { DisputeStatusFilter } from "@/lib/disputes/helpers";
import { useAuthStore } from "@/stores/auth-store";
import { useModeStore, type UserMode } from "@/stores/mode-store";
import type { Dispute } from "@/types/dispute.types";

const DEFAULT_PAGE_SIZE = 10;

interface UseDisputeListOptions {
  pageSize?: number;
  /** Mode the app shell should display while the list is open. */
  mode: UserMode;
}

export interface UseDisputeListResult {
  disputes: Dispute[];
  filter: DisputeStatusFilter;
  changeFilter: (next: DisputeStatusFilter) => void;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  loadMore: () => Promise<void>;
  refresh: () => void;
}

/**
 * Paginated dispute list with status filtering.
 *
 * Shared by `/app/disputes` (client) and `/app/freelancer/disputes` (freelancer),
 * which only differ in their layout — never in how they read the API.
 */
export function useDisputeList({
  pageSize = DEFAULT_PAGE_SIZE,
  mode,
}: UseDisputeListOptions): UseDisputeListResult {
  const token = useAuthStore((state) => state.token);
  const userId = useAuthStore((state) => state.user?.id);
  const setMode = useModeStore((state) => state.setMode);

  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<DisputeStatusFilter>("all");
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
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

    async function fetchFirstPage(): Promise<void> {
      setIsLoading(true);
      setError(null);
      setPage(1);
      setDisputes([]);
      try {
        const result = await listDisputes(
          token,
          {
            status: filter === "all" ? undefined : filter,
            page: 1,
            limit: pageSize,
          },
          userId
        );
        if (cancelled) return;
        setDisputes(result.data);
        setHasMore(result.hasMore);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load disputes");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void fetchFirstPage();

    return () => {
      cancelled = true;
    };
  }, [mounted, token, filter, refreshKey, userId, pageSize]);

  const loadMore = useCallback(async (): Promise<void> => {
    if (isLoadingMore || !hasMore) return;

    const nextPage = page + 1;
    setIsLoadingMore(true);
    try {
      const result = await listDisputes(
        token,
        {
          status: filter === "all" ? undefined : filter,
          page: nextPage,
          limit: pageSize,
        },
        userId
      );
      setDisputes((prev) => [...prev, ...result.data]);
      setHasMore(result.hasMore);
      setPage(nextPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load more disputes");
    } finally {
      setIsLoadingMore(false);
    }
  }, [filter, hasMore, isLoadingMore, page, pageSize, token, userId]);

  const changeFilter = useCallback((next: DisputeStatusFilter): void => {
    setFilter((current) => (current === next ? current : next));
  }, []);

  const refresh = useCallback((): void => {
    setRefreshKey((key) => key + 1);
  }, []);

  return {
    disputes,
    filter,
    changeFilter,
    isLoading,
    isLoadingMore,
    hasMore,
    error,
    loadMore,
    refresh,
  };
}
