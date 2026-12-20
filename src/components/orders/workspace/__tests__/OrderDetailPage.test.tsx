import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "ord_1" }) }));
vi.mock("@/components/orders/legacy/LegacyOrderDetail", () => ({
  LegacyOrderDetail: ({ orderId }: { orderId: string }) => <p>legacy {orderId}</p>,
}));
vi.mock("@/components/orders/workspace/OrderWorkspace", () => ({
  OrderWorkspace: ({ orderId }: { orderId: string }) => <p>workspace {orderId}</p>,
}));

describe("order page flag", () => {
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ["", "legacy ord_1"],
    ["false", "legacy ord_1"],
    ["true", "workspace ord_1"],
  ])("NEXT_PUBLIC_ORDER_WORKSPACE=%s shows %s", async (value, text) => {
    vi.stubEnv("NEXT_PUBLIC_ORDER_WORKSPACE", value);
    const { default: OrderDetailPage } = await import("@/app/app/orders/[id]/page");
    render(<OrderDetailPage />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });
});
