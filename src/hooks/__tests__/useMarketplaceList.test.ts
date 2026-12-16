import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useMarketplaceList } from "@/hooks/useMarketplaceList";

interface Item {
  id: string;
}

interface Filters {
  category: string;
}

const INITIAL_FILTERS: Filters = { category: "" };

function page(ids: string[], hasMore = false, nextCursor?: string) {
  return { data: ids.map((id) => ({ id })), hasMore, nextCursor };
}

describe("useMarketplaceList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads the first page with the initial filters", async () => {
    const fetchPage = vi.fn().mockResolvedValue(page(["a", "b"]));

    const { result } = renderHook(() =>
      useMarketplaceList<Item, Filters>({ fetchPage, initialFilters: INITIAL_FILTERS })
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(result.current.hasMore).toBe(false);
    expect(result.current.hasActiveFilters).toBe(false);
    expect(fetchPage).toHaveBeenCalledWith({
      filters: INITIAL_FILTERS,
      search: "",
      limit: 18,
    });
  });

  it("refetches from page 1 when filters change", async () => {
    const fetchPage = vi.fn().mockResolvedValue(page(["a"]));

    const { result } = renderHook(() =>
      useMarketplaceList<Item, Filters>({ fetchPage, initialFilters: INITIAL_FILTERS })
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.setFilters({ category: "DESIGN" }));

    await waitFor(() =>
      expect(fetchPage).toHaveBeenLastCalledWith({
        filters: { category: "DESIGN" },
        search: "",
        limit: 18,
      })
    );
    expect(result.current.hasActiveFilters).toBe(true);
  });

  it("applies the typed search only on submit", async () => {
    const fetchPage = vi.fn().mockResolvedValue(page([]));

    const { result } = renderHook(() =>
      useMarketplaceList<Item, Filters>({ fetchPage, initialFilters: INITIAL_FILTERS })
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.setSearchInput("  logo  "));
    // Typing alone does not refetch.
    expect(fetchPage).toHaveBeenCalledTimes(1);

    act(() => result.current.submitSearch());

    await waitFor(() =>
      expect(fetchPage).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: "logo" })
      )
    );
    expect(result.current.searchText).toBe("logo");
  });

  it("appends the next page when loadMore runs", async () => {
    const fetchPage = vi
      .fn()
      .mockResolvedValueOnce(page(["a"], true, "cur_1"))
      .mockResolvedValueOnce(page(["b"], false));

    const { result } = renderHook(() =>
      useMarketplaceList<Item, Filters>({ fetchPage, initialFilters: INITIAL_FILTERS })
    );
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    await act(async () => {
      await result.current.loadMore();
    });

    expect(result.current.items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(result.current.hasMore).toBe(false);
    expect(fetchPage).toHaveBeenLastCalledWith({
      filters: INITIAL_FILTERS,
      search: "",
      cursor: "cur_1",
      limit: 18,
    });
  });

  it("surfaces the fetch error", async () => {
    const fetchPage = vi.fn().mockRejectedValue(new Error("network down"));

    const { result } = renderHook(() =>
      useMarketplaceList<Item, Filters>({ fetchPage, initialFilters: INITIAL_FILTERS })
    );

    await waitFor(() => expect(result.current.error).toBe("network down"));
    expect(result.current.isLoading).toBe(false);
  });

  it("resetAllFilters clears filters and search", async () => {
    const fetchPage = vi.fn().mockResolvedValue(page([]));

    const { result } = renderHook(() =>
      useMarketplaceList<Item, Filters>({ fetchPage, initialFilters: INITIAL_FILTERS })
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.setFilters({ category: "DESIGN" });
      result.current.setSearchInput("logo");
      result.current.submitSearch();
    });
    await waitFor(() => expect(result.current.hasActiveFilters).toBe(true));

    act(() => result.current.resetAllFilters());

    expect(result.current.filters).toEqual(INITIAL_FILTERS);
    expect(result.current.searchText).toBe("");
    expect(result.current.searchInput).toBe("");
  });
});
