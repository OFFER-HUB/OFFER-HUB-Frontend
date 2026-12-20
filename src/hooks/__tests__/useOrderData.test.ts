import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useOrderData } from "@/hooks/useOrderData";
import { useAuthStore } from "@/stores/auth-store";
import type { Order } from "@/types/order.types";

vi.mock("@/lib/api/orders", () => ({
  getOrderById: vi.fn(),
}));
vi.mock("@/lib/api/reviews", () => ({
  getOrderReview: vi.fn().mockResolvedValue(null),
}));

import { getOrderById } from "@/lib/api/orders";

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: "ord_1",
    buyerId: "usr_buyer",
    sellerId: "usr_seller",
    source: "DIRECT",
    title: "Test order",
    description: "",
    amount: "100.00",
    status: "IN_PROGRESS",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

/** Flushes pending microtasks (the resolved-promise chains inside the hook's effects). */
async function flush() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("useOrderData — refetch", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useAuthStore.setState({ token: "tok", isAuthenticated: true, hasHydrated: true } as any);
    (getOrderById as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(order());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("never reads the order twice at once: calls during a read share one more read after it", async () => {
    const { result } = renderHook(() => useOrderData("ord_1"));
    await flush();
    expect(getOrderById).toHaveBeenCalledTimes(1);

    let finish!: (value: Order) => void;
    vi.mocked(getOrderById).mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    vi.mocked(getOrderById).mockResolvedValueOnce(order({ status: "DELIVERED" }));
    let all!: Promise<unknown>;
    act(() => {
      all = Promise.all([result.current.refetch(), result.current.refetch(), result.current.refetch()]);
    });
    expect(getOrderById).toHaveBeenCalledTimes(2);

    await act(async () => {
      finish(order());
      await all;
    });
    expect(getOrderById).toHaveBeenCalledTimes(3);
    expect(result.current.order?.status).toBe("DELIVERED");
    expect(result.current.isRefetching).toBe(false);
  });

  it("a read that started before an action doesn't undo its result", async () => {
    const { result } = renderHook(() => useOrderData("ord_1"));
    await flush();

    let finish!: (value: Order) => void;
    vi.mocked(getOrderById).mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    let pending!: Promise<void>;
    act(() => {
      pending = result.current.refetch();
    });
    act(() => result.current.setOrder(order({ status: "CANCELLED" })));
    await act(async () => {
      finish(order());
      await pending;
    });
    expect(result.current.order?.status).toBe("CANCELLED");
  });

  it("a failed refetch rejects, keeps the order and lets the next one through", async () => {
    const { result } = renderHook(() => useOrderData("ord_1"));
    await flush();

    vi.mocked(getOrderById).mockRejectedValueOnce(new Error("offline"));
    await act(async () => {
      await expect(result.current.refetch()).rejects.toThrow("offline");
    });
    expect(result.current.order).not.toBeNull();
    await act(async () => result.current.refetch());
    expect(result.current.isRefetching).toBe(false);
  });

  it("refetch() flips isRefetching on and back off, for the manual refresh button's spinner", async () => {
    const { result } = renderHook(() => useOrderData("ord_1"));
    await flush();
    expect(result.current.order).not.toBeNull();

    expect(result.current.isRefetching).toBe(false);

    let pending!: Promise<void>;
    act(() => {
      pending = result.current.refetch();
    });
    expect(result.current.isRefetching).toBe(true);

    await act(async () => {
      await pending;
    });
    expect(result.current.isRefetching).toBe(false);
  });
});
