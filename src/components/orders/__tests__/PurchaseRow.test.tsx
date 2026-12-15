import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PurchaseRow } from "@/components/orders/PurchaseRow";
import type { Order } from "@/types/order.types";

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: "ord_1",
    buyerId: "usr_buyer",
    sellerId: "usr_seller",
    source: "DIRECT",
    title: "Landing page",
    description: "",
    amount: "300.00",
    status: "IN_PROGRESS",
    createdAt: "2026-01-05T00:00:00.000Z",
    updatedAt: "2026-01-05T00:00:00.000Z",
    ...overrides,
  };
}

describe("PurchaseRow", () => {
  it("renders the order title, status and amount", () => {
    render(
      <PurchaseRow
        order={order({
          metadata: { serviceTitle: "Mobile app design", deliveryDays: 10 },
          seller: { id: "s1", email: "sarah@example.com" },
        })}
      />
    );

    expect(screen.getByText("Mobile app design")).toBeInTheDocument();
    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("sarah")).toBeInTheDocument();
    expect(screen.getByText("$300")).toBeInTheDocument();
    expect(screen.getByText("10 days delivery")).toBeInTheDocument();
  });

  it("falls back to the order title when no service title is present", () => {
    render(<PurchaseRow order={order()} />);

    expect(screen.getByText("Landing page")).toBeInTheDocument();
  });
});
