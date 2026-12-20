import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ServiceStatsCard } from "@/components/services/ServiceStatsCard";
import type { ServiceOrder } from "@/types/service.types";

const order = (status: ServiceOrder["status"], price: string): ServiceOrder => ({
  id: `ord_${status}`,
  clientId: "usr_1",
  clientName: "Ana",
  status,
  price,
  orderedAt: "2026-12-01T12:00:00.000Z",
});

describe("ServiceStatsCard", () => {
  it("shows no numbers before the first completed order", () => {
    render(<ServiceStatsCard service={{ totalOrders: 0, averageRating: null }} orders={[]} activeOrders={0} />);
    expect(screen.getByText("Stats appear after your first order.")).toBeInTheDocument();
    expect(screen.queryByText("Total orders")).toBeNull();
  });

  it("adds up what the completed orders paid, not the refunded ones", () => {
    const orders = [order("COMPLETED", "300.00"), order("RELEASED", "50.50"), order("REFUNDED", "99.00"), order("IN_PROGRESS", "10.00")];
    render(<ServiceStatsCard service={{ totalOrders: 2, averageRating: "4.80" }} orders={orders} activeOrders={1} />);
    expect(screen.getByText("$350.50 USDC")).toBeInTheDocument();
    expect(screen.getByText("4.8")).toBeInTheDocument();
    expect(screen.queryByText("Completion Rate")).toBeNull();
  });

  it("leaves out what it doesn't know", () => {
    render(<ServiceStatsCard service={{ totalOrders: 2, averageRating: null }} orders={null} activeOrders={0} />);
    expect(screen.getByText("Total orders")).toBeInTheDocument();
    for (const label of ["Revenue", "Active orders", "Rating"]) expect(screen.queryByText(label)).toBeNull();
  });
});
