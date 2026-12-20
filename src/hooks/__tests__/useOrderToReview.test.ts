import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useOrderToReview } from "@/hooks/useOrderToReview";
import type { Application } from "@/types/application.types";

const getOrderById = vi.fn();
const getOrderReview = vi.fn();
vi.mock("@/lib/api/orders", () => ({ getOrderById: (...a: unknown[]) => getOrderById(...a) }));
vi.mock("@/lib/api/reviews", () => ({ getOrderReview: (...a: unknown[]) => getOrderReview(...a) }));

const HIRED = [{ id: "app_1", status: "HIRED", orderId: "ord_1" }] as Application[];

describe("useOrderToReview", () => {
  beforeEach(() => {
    getOrderById.mockReset().mockResolvedValue({ status: "COMPLETED" });
    getOrderReview.mockReset().mockResolvedValue(null);
  });

  it("gives the order once it is completed without a review", async () => {
    const { result } = renderHook(() => useOrderToReview(HIRED, "tok"));
    await waitFor(() => expect(result.current).toBe("ord_1"));
  });

  it("gives nothing when it was already reviewed", async () => {
    getOrderReview.mockResolvedValue({ id: "rev_1" });
    const { result } = renderHook(() => useOrderToReview(HIRED, "tok"));
    await waitFor(() => expect(getOrderReview).toHaveBeenCalled());
    expect(result.current).toBeNull();
  });

  it("gives nothing while the order is in progress, or with nobody hired", async () => {
    getOrderById.mockResolvedValue({ status: "IN_PROGRESS" });
    const { result, rerender } = renderHook(({ apps }) => useOrderToReview(apps, "tok"), { initialProps: { apps: HIRED } });
    await waitFor(() => expect(getOrderById).toHaveBeenCalled());
    rerender({ apps: [] });
    expect(getOrderReview).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });
});
