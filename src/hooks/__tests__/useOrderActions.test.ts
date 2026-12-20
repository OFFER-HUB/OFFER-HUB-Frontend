import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useOrderActions } from "@/hooks/useOrderActions";
import type { Order } from "@/types/order.types";

const start = vi.hoisted(() => vi.fn());
const submitOrderReview = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/reviews", () => ({ submitOrderReview, submitReviewResponse: vi.fn() }));
vi.mock("@/components/signing/SigningFlowProvider", () => ({ useSigningFlow: () => ({ start }) }));
vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) => selector({ token: "jwt-token", user: { id: "usr_buyer" } }),
}));

const ORDER = { id: "ord_1", status: "IN_PROGRESS" } as Order;
const refetchOrder = vi.fn();

function setup(isBuyer = true): { current: ReturnType<typeof useOrderActions> } {
  return renderHook(() =>
    useOrderActions({
      orderId: "ord_1",
      order: ORDER,
      review: null,
      isBuyer,
      onOrderChange: vi.fn(),
      onReviewChange: vi.fn(),
      refetchOrder,
    })
  ).result;
}

beforeEach(() => {
  vi.clearAllMocks();
  start.mockResolvedValue(undefined);
  refetchOrder.mockResolvedValue(undefined);
});

describe("on-chain actions", () => {
  const dispute = { reason: "QUALITY_ISSUE" as const, description: "Two pages are missing." };

  it.each<[string, (a: ReturnType<typeof useOrderActions>) => void, string, unknown]>([
    ["lock", (a) => a.handleLockPayment(), "lockPayment", undefined],
    ["deliver", (a) => a.handleMarkCompleted(), "markDelivered", undefined],
    ["release", (a) => a.handleReleaseFunds(), "approveAndRelease", undefined],
    ["dispute", (a) => a.handleOpenDispute(dispute), "openDispute", dispute],
    ["refund", (a) => a.handleRequestRefund({ reason: "Never delivered" }), "refund", { reason: "Never delivered" }],
  ])("%s starts its own flow with what the user wrote", (_name, run, flowId, input) => {
    const result = setup();
    act(() => run(result.current));
    expect(start.mock.calls[0][0].id).toBe(flowId);
    expect(start.mock.calls[0][1]).toMatchObject({ orderId: "ord_1", callerRole: "buyer", order: ORDER });
    expect(start.mock.calls[0][1].input).toEqual(input);
  });

  it("the freelancer signs as seller", () => {
    const result = setup(false);
    act(() => result.current.handleMarkCompleted());
    expect(start.mock.calls[0][1].callerRole).toBe("seller");
  });

  it("reads the order again at the end, and also when the user stops halfway", () => {
    const result = setup();
    act(() => result.current.handleLockPayment());
    act(() => start.mock.calls[0][1].onCancel());
    expect(refetchOrder).toHaveBeenCalledTimes(1);
    expect(result.current.success).toBeNull();
    act(() => start.mock.calls[0][1].onDone([]));
    expect(refetchOrder).toHaveBeenCalledTimes(2);
    expect(result.current.success).toBe("Payment locked. The freelancer can start.");
  });

  it("shows why a flow can't start", async () => {
    start.mockRejectedValue(new Error("Claim your wallet first"));
    const result = setup();
    await act(async () => result.current.handleReleaseFunds());
    expect(result.current.error).toBe("Claim your wallet first");
  });
});

it("submits a review with only what the API accepts", async () => {
  submitOrderReview.mockResolvedValue({ id: "rev_1" });
  const order = { ...ORDER, seller: { id: "usr_seller" } } as Order;
  const onReviewChange = vi.fn();
  const { result } = renderHook(() =>
    useOrderActions({ orderId: "ord_1", order, review: null, isBuyer: true, onOrderChange: vi.fn(), onReviewChange, refetchOrder })
  );
  await act(() => result.current.handleSubmitReview(5, "Great work, on time."));
  expect(submitOrderReview).toHaveBeenCalledWith("jwt-token", {
    orderId: "ord_1",
    rating: 5,
    comment: "Great work, on time.",
    revieweeId: "usr_seller",
  });
  expect(onReviewChange).toHaveBeenCalledWith({ id: "rev_1" });
});
