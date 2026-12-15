import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useDisputeForm } from "@/hooks/useDisputeForm";
import { useAuthStore } from "@/stores/auth-store";
import { listOrders, openDispute } from "@/lib/api/orders";
import type { Order } from "@/types/order.types";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/api/orders", () => ({
  listOrders: vi.fn(),
  openDispute: vi.fn(),
}));

const listOrdersMock = listOrders as unknown as ReturnType<typeof vi.fn>;
const openDisputeMock = openDispute as unknown as ReturnType<typeof vi.fn>;

const ORDER_PARAM_KEYS = ["orderId", "offerId"];

function order(): Order {
  return {
    id: "ord_1",
    buyerId: "usr_1",
    sellerId: "usr_2",
    source: "DIRECT",
    title: "Landing page",
    description: "",
    amount: "300.00",
    status: "IN_PROGRESS",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function submitEvent(): React.FormEvent {
  return { preventDefault: vi.fn() } as unknown as React.FormEvent;
}

describe("useDisputeForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      token: "tok",
      user: { id: "usr_1" },
      isAuthenticated: true,
      hasHydrated: true,
    } as never);
    listOrdersMock.mockResolvedValue([order()]);
  });

  it("loads the in-progress orders the client can dispute", async () => {
    const { result } = renderHook(() =>
      useDisputeForm({
        openedBy: "BUYER",
        orderRole: "buyer",
        orderParamKeys: ORDER_PARAM_KEYS,
        redirectTo: "/app/disputes?created=true",
        mode: "client",
      })
    );

    await waitFor(() => expect(result.current.ordersLoading).toBe(false));

    expect(result.current.eligibleOrders.map((item) => item.id)).toEqual(["ord_1"]);
    expect(listOrdersMock).toHaveBeenCalledWith("tok", "usr_1", {
      role: "buyer",
      status: "IN_PROGRESS",
    });
  });

  it("blocks submission and reports every missing field", async () => {
    const { result } = renderHook(() =>
      useDisputeForm({
        openedBy: "BUYER",
        orderRole: "buyer",
        orderParamKeys: ORDER_PARAM_KEYS,
        redirectTo: "/app/disputes?created=true",
        mode: "client",
      })
    );

    await act(async () => {
      await result.current.submit(submitEvent());
    });

    expect(openDisputeMock).not.toHaveBeenCalled();
    expect(result.current.errors).toEqual({
      order: "Please select an order",
      reason: "Please select a reason",
      description: "Please provide a description",
    });
  });

  it("opens the dispute and redirects once the form is valid", async () => {
    openDisputeMock.mockResolvedValue(undefined);

    const { result } = renderHook(() =>
      useDisputeForm({
        openedBy: "SELLER",
        orderRole: "seller",
        orderParamKeys: ORDER_PARAM_KEYS,
        redirectTo: "/app/freelancer/disputes?created=true",
        mode: "freelancer",
      })
    );

    act(() => {
      result.current.setOrderId("ord_1");
      result.current.setReason("quality_issues");
      result.current.setDescription(
        "The delivered work was missing half of the agreed sections."
      );
    });

    await act(async () => {
      await result.current.submit(submitEvent());
    });

    expect(openDisputeMock).toHaveBeenCalledWith("tok", {
      orderId: "ord_1",
      openedBy: "SELLER",
      reason: "QUALITY_ISSUE",
      evidence: undefined,
    });
    expect(push).toHaveBeenCalledWith("/app/freelancer/disputes?created=true");
  });

  it("keeps the user on the form and surfaces the API message on failure", async () => {
    openDisputeMock.mockRejectedValue(new Error("Order already disputed"));

    const { result } = renderHook(() =>
      useDisputeForm({
        openedBy: "BUYER",
        orderRole: "buyer",
        orderParamKeys: ORDER_PARAM_KEYS,
        redirectTo: "/app/disputes?created=true",
        mode: "client",
      })
    );

    act(() => {
      result.current.setOrderId("ord_1");
      result.current.setReason("other");
      result.current.setDescription(
        "We agreed on a revision that was never delivered by the freelancer."
      );
    });

    await act(async () => {
      await result.current.submit(submitEvent());
    });

    expect(result.current.errors.submit).toBe("Order already disputed");
    expect(result.current.isSubmitting).toBe(false);
    expect(push).not.toHaveBeenCalled();
  });
});
