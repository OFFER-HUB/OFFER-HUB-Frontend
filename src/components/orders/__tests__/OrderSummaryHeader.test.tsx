import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OrderSummaryHeader } from "@/components/orders/OrderSummaryHeader";
import type { Order } from "@/types/order.types";

const ORDER: Order = {
  id: "ord_1",
  buyerId: "usr_buyer",
  sellerId: "usr_seller",
  source: "DIRECT",
  title: "Landing page redesign",
  description: "",
  amount: "450.00",
  status: "IN_PROGRESS",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("OrderSummaryHeader — refresh button", () => {
  it("renders no refresh button when onRefresh is not provided", () => {
    render(<OrderSummaryHeader order={ORDER} />);
    expect(screen.queryByTitle("Refresh order")).not.toBeInTheDocument();
  });

  it("calls onRefresh when clicked", async () => {
    const onRefresh = vi.fn();
    render(<OrderSummaryHeader order={ORDER} onRefresh={onRefresh} />);

    await userEvent.click(screen.getByTitle("Refresh order"));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("disables the button and spins the icon while isRefreshing", () => {
    render(
      <OrderSummaryHeader
        order={ORDER}
        onRefresh={vi.fn()}
        isRefreshing
      />,
    );

    const button = screen.getByTitle("Refresh order");
    expect(button).toBeDisabled();
    expect(button.querySelector("svg")).toHaveClass("animate-spin");
  });
});

describe("OrderSummaryHeader — status", () => {
  it.each([
    ["DISPUTED", "In dispute"],
    ["ESCROW_FUNDED", "In progress"],
    ["RELEASE_REQUESTED", "Releasing"],
  ] as const)("shows the label of %s, not the raw value", (status, label) => {
    render(<OrderSummaryHeader order={{ ...ORDER, status }} />);
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.queryByText(status)).not.toBeInTheDocument();
  });

  it("shows a late order as late", () => {
    render(<OrderSummaryHeader order={{ ...ORDER, late: true }} />);
    expect(screen.getByText("Late")).toBeInTheDocument();
  });
});
