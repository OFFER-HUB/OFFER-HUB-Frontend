import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OrderCard } from "@/components/services/OrderCard";
import type { ServiceOrder } from "@/types/service.types";

const ORDER: ServiceOrder = {
  id: "ord_1",
  clientId: "usr_1",
  clientName: "Ana López",
  status: "IN_PROGRESS",
  price: "120.00",
  orderedAt: "2026-12-01T12:00:00.000Z",
};

describe("services/OrderCard", () => {
  it("shows the label of an API status instead of an empty badge", () => {
    render(<OrderCard order={ORDER} />);
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });

  it("links to the real conversation and order, and offers no rating", () => {
    render(<OrderCard order={{ ...ORDER, status: "COMPLETED" }} />);
    expect(screen.getByRole("link", { name: "Message" })).toHaveAttribute("href", "/app/chat?userId=usr_1");
    expect(screen.getByRole("link", { name: /view order/i })).toHaveAttribute("href", "/app/orders/ord_1");
    expect(screen.queryByTitle(/rate client/i)).toBeNull();
  });
});
