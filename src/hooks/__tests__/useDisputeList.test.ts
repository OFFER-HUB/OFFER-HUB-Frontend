import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useDisputeList } from "@/hooks/useDisputeList";
import { useAuthStore } from "@/stores/auth-store";
import { listDisputes } from "@/lib/api/disputes";
import type { Dispute } from "@/types/dispute.types";

vi.mock("@/lib/api/disputes", () => ({
  listDisputes: vi.fn(),
}));

const listDisputesMock = listDisputes as unknown as ReturnType<typeof vi.fn>;

function dispute(id: string): Dispute {
  return {
    id,
    offerId: "off_1",
    offerTitle: "Landing page",
    reason: "quality_issues",
    description: "Not the agreed scope.",
    status: "open",
    evidence: [],
    events: [],
    comments: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("useDisputeList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      token: "tok",
      user: { id: "usr_1" },
      isAuthenticated: true,
      hasHydrated: true,
    } as never);
  });

  it("loads the first page for the signed-in user", async () => {
    listDisputesMock.mockResolvedValue({ data: [dispute("dsp_1")], hasMore: false });

    const { result } = renderHook(() => useDisputeList({ mode: "client" }));

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.disputes.map((item) => item.id)).toEqual(["dsp_1"]);
    expect(result.current.hasMore).toBe(false);
    expect(listDisputesMock).toHaveBeenCalledWith(
      "tok",
      { status: undefined, page: 1, limit: 10 },
      "usr_1"
    );
  });

  it("refetches page 1 with the selected status when the filter changes", async () => {
    listDisputesMock.mockResolvedValue({ data: [], hasMore: false });

    const { result } = renderHook(() => useDisputeList({ mode: "client" }));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => result.current.changeFilter("under_review"));
    await waitFor(() => expect(result.current.filter).toBe("under_review"));
    await waitFor(() =>
      expect(listDisputesMock).toHaveBeenLastCalledWith(
        "tok",
        { status: "under_review", page: 1, limit: 10 },
        "usr_1"
      )
    );
  });

  it("appends the next page instead of replacing the list", async () => {
    listDisputesMock
      .mockResolvedValueOnce({ data: [dispute("dsp_1")], hasMore: true })
      .mockResolvedValueOnce({ data: [dispute("dsp_2")], hasMore: false });

    const { result } = renderHook(() => useDisputeList({ mode: "client" }));
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    await act(async () => {
      await result.current.loadMore();
    });

    expect(result.current.disputes.map((item) => item.id)).toEqual(["dsp_1", "dsp_2"]);
    expect(result.current.hasMore).toBe(false);
    expect(listDisputesMock).toHaveBeenLastCalledWith(
      "tok",
      { status: undefined, page: 2, limit: 10 },
      "usr_1"
    );
  });

  it("surfaces the API error message", async () => {
    listDisputesMock.mockRejectedValue(new Error("Failed to fetch disputes"));

    const { result } = renderHook(() => useDisputeList({ mode: "freelancer" }));

    await waitFor(() => expect(result.current.error).toBe("Failed to fetch disputes"));
    expect(result.current.isLoading).toBe(false);
  });
});
