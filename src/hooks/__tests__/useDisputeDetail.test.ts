import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useDisputeDetail } from "@/hooks/useDisputeDetail";
import { useAuthStore } from "@/stores/auth-store";
import { cancelDispute, getDisputeById } from "@/lib/api/disputes";
import type { Dispute } from "@/types/dispute.types";

vi.mock("@/lib/api/disputes", () => ({
  getDisputeById: vi.fn(),
  cancelDispute: vi.fn(),
}));

const getDisputeByIdMock = getDisputeById as unknown as ReturnType<typeof vi.fn>;
const cancelDisputeMock = cancelDispute as unknown as ReturnType<typeof vi.fn>;

function dispute(overrides: Partial<Dispute> = {}): Dispute {
  return {
    id: "dsp_1",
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
    ...overrides,
  };
}

describe("useDisputeDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      token: "tok",
      user: { id: "usr_1" },
      isAuthenticated: true,
      hasHydrated: true,
    } as never);
  });

  it("loads one dispute for the current user", async () => {
    getDisputeByIdMock.mockResolvedValue(dispute());

    const { result } = renderHook(() =>
      useDisputeDetail({ disputeId: "dsp_1", mode: "client" })
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.dispute?.id).toBe("dsp_1");
    expect(getDisputeByIdMock).toHaveBeenCalledWith("tok", "dsp_1", "usr_1");
  });

  it("exposes the API error and clears the dispute", async () => {
    getDisputeByIdMock.mockRejectedValue(new Error("Dispute not found"));

    const { result } = renderHook(() =>
      useDisputeDetail({ disputeId: "dsp_404", mode: "freelancer" })
    );

    await waitFor(() => expect(result.current.error).toBe("Dispute not found"));
    expect(result.current.dispute).toBeNull();
  });

  it("replaces the dispute with the cancelled one", async () => {
    getDisputeByIdMock.mockResolvedValue(dispute());
    cancelDisputeMock.mockResolvedValue(dispute({ status: "closed" }));

    const { result } = renderHook(() =>
      useDisputeDetail({ disputeId: "dsp_1", mode: "client" })
    );
    await waitFor(() => expect(result.current.dispute).not.toBeNull());

    await act(async () => {
      await result.current.cancel();
    });

    expect(cancelDisputeMock).toHaveBeenCalledWith("tok", "dsp_1", "usr_1");
    expect(result.current.dispute?.status).toBe("closed");
    expect(result.current.isCancelling).toBe(false);
  });
});
