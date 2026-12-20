import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OfferRow } from "@/components/offers/OfferRow";
import type { ClientOffer } from "@/types/client-offer.types";

function offer(overrides: Partial<ClientOffer> = {}): ClientOffer {
  return {
    id: "off_1",
    title: "Landing page",
    category: "Web Development",
    budget: 2500,
    deadline: "2026-02-15",
    status: "active",
    applicants: 8,
    createdAt: "2026-01-05",
    ...overrides,
  };
}

describe("OfferRow", () => {
  it("renders offer details and the action buttons", () => {
    const onDelete = vi.fn();
    render(<OfferRow offer={offer()} onDelete={onDelete} />);

    expect(screen.getByText("Landing page")).toBeInTheDocument();
    expect(screen.getByText("Web Development")).toBeInTheDocument();
    expect(screen.getByText("$2,500")).toBeInTheDocument();
    expect(screen.getByText("8 applicants")).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByTitle("View")).toBeInTheDocument();
    expect(screen.getByTitle("Edit")).toBeInTheDocument();
    expect(screen.getByTitle("Delete")).toBeInTheDocument();
  });

  it("calls onDelete when the delete button is clicked", () => {
    const onDelete = vi.fn();
    render(<OfferRow offer={offer()} onDelete={onDelete} />);

    fireEvent.click(screen.getByTitle("Delete"));
    expect(onDelete).toHaveBeenCalledWith("off_1");
  });
});
