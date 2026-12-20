import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OrderCard } from "@/components/services/OrderCard";
import type { ServiceOrder } from "@/types/service.types";

const ORDER: ServiceOrder = {
  id: "ord_1",
  serviceId: "svc_1",
  clientId: "usr_1",
  clientName: "Ana López",
  clientAvatar: "AL",
  status: "IN_PROGRESS",
  price: 120,
  orderedAt: "2026-12-01T00:00:00.000Z",
  deliveryDate: "2026-12-10T00:00:00.000Z",
  hasDispute: false,
};

describe("services/OrderCard", () => {
  it("shows the label of an API status instead of an empty badge", () => {
    render(<OrderCard order={ORDER} onRateClient={vi.fn()} />);
    expect(screen.getByText("In progress")).toBeInTheDocument();
  });
});
