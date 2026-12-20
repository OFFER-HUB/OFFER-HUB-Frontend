"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const PAGE_SIZE = 18;

interface MarketplacePage<T> {
  data: T[];
  hasMore: boolean;
  nextCursor?: string;
}

interface UseMarketplaceListOptions<T, F> {
  /** Loads one page; receives the active filters, applied search and cursor. */
  fetchPage: (params: {
    filters: F;
    search: string;
    cursor?: string;
    limit: number;
  }) => Promise<MarketplacePage<T>>;
  initialFilters: F;
  /** Label of the "no filter" value, used for the active-filter chips. */
  emptyLabel?: string;
}

interface UseMarketplaceListResult<T, F> {
  items: T[];
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  filters: F;
  setFilters: (filters: F) => void;
  searchInput: string;
  setSearchInput: (value: string) => void;
  searchText: string;
  submitSearch: () => void;
  clearSearch: () => void;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  hasActiveFilters: boolean;
  resetAllFilters: () => void;
}

/**
 * Fetch / paginate / filter state shared by the marketplace offers and
 * services list pages. Both pages only differ in the API call and the card
 * they render, never in how they page or filter.
 */
export function useMarketplaceList<T, F>({
  fetchPage,
  initialFilters,
}: UseMarketplaceListOptions<T, F>): UseMarketplaceListResult<T, F> {
  const [items, setItems] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState<F>(initialFilters);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | undefined>();

  useEffect(() => {
    let cancelled = false;

    async function fetchFirstPage(): Promise<void> {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetchPage({
          filters,
          search: searchText,
          limit: PAGE_SIZE,
        });
        if (cancelled) return;
        setItems(response.data);
        setHasMore(response.hasMore);
        setNextCursor(response.nextCursor);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to fetch results");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void fetchFirstPage();

    return () => {
      cancelled = true;
    };
  }, [fetchPage, filters, searchText]);

  const loadMore = useCallback(async (): Promise<void> => {
    if (!hasMore || !nextCursor || isLoadingMore) return;

    setIsLoadingMore(true);
    try {
      const response = await fetchPage({
        filters,
        search: searchText,
        cursor: nextCursor,
        limit: PAGE_SIZE,
      });
      setItems((prev) => [...prev, ...response.data]);
      setHasMore(response.hasMore);
      setNextCursor(response.nextCursor);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load more results");
    } finally {
      setIsLoadingMore(false);
    }
  }, [fetchPage, filters, hasMore, isLoadingMore, nextCursor, searchText]);

  const submitSearch = useCallback((): void => {
    setSearchText(searchInput.trim());
  }, [searchInput]);

  const clearSearch = useCallback((): void => {
    setSearchInput("");
    setSearchText("");
  }, []);

  const hasActiveFilters = useMemo(
    () => JSON.stringify(filters) !== JSON.stringify(initialFilters) || Boolean(searchText),
    [filters, initialFilters, searchText]
  );

  const resetAllFilters = useCallback((): void => {
    setSearchInput("");
    setSearchText("");
    setFilters(initialFilters);
  }, [initialFilters]);

  return {
    items,
    isLoading,
    isLoadingMore,
    error,
    filters,
    setFilters,
    searchInput,
    setSearchInput,
    searchText,
    submitSearch,
    clearSearch,
    hasMore,
    loadMore,
    hasActiveFilters,
    resetAllFilters,
  };
}
