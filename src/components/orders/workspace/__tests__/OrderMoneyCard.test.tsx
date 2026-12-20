import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OrderMoneyCard } from "@/components/orders/workspace/OrderMoneyCard";
import type { Order } from "@/types/order.types";

const FEES = { platformFeePercent: 5, trustlessWorkFeePercent: 0.3, payoutAmount: "284.10" } as Order["feeBreakdown"];
const order = (extra: Partial<Order> = {}) =>
  ({ status: "IN_PROGRESS", amount: "300.00", feeBreakdown: FEES, ...extra }) as Order;

describe("OrderMoneyCard", () => {
  it("shows what is held and what reaches the freelancer", () => {
    render(<OrderMoneyCard order={order()} viewer="buyer" />);
    expect(screen.getByText("In escrow").nextSibling).toHaveTextContent("$300.00 USDC");
    expect(screen.getByText("Freelancer receives").nextSibling).toHaveTextContent("$284.10 USDC");
    expect(screen.getByText("After the 5% OfferHub fee and the 0.3% contract fee")).toBeInTheDocument();
  });

  it("does not say the money is in escrow before it is paid", () => {
    render(<OrderMoneyCard order={order({ status: "ORDER_CREATED" })} viewer="seller" />);
    expect(screen.getByText("Order amount")).toBeInTheDocument();
    expect(screen.getByText("You receive")).toBeInTheDocument();
  });

  it("links to the contract only when there is one", () => {
    const { rerender } = render(<OrderMoneyCard order={order()} viewer="buyer" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Contract not created yet")).toBeInTheDocument();
    const escrow = { id: "esc_1", status: "FUNDED", trustlessContractId: "CABC" };
    rerender(<OrderMoneyCard order={order({ escrow })} viewer="buyer" />);
    expect(screen.getByRole("link", { name: "View contract" })).toHaveAttribute(
      "href",
      expect.stringContaining("/contract/CABC")
    );
  });
});
