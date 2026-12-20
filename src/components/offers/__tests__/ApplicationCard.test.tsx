import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ApplicationCard } from "@/components/offers/ApplicationCard";
import type { Application } from "@/types/application.types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

const mockApp: Application = {
  id: "app-1",
  offerId: "offer-1",
  freelancerId: "freelancer-1",
  coverLetter: "I have 5+ years of experience in React and Node.js.",
  proposedRate: "500",
  status: "PENDING",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
  offer: {
    id: "offer-1",
    title: "Build Marketplace Frontend",
    budget: "600",
    userId: "client-1",
  },
  freelancer: {
    id: "freelancer-1",
    username: "johnd",
    firstName: "John",
    lastName: "Doe",
    avatarUrl: "https://img.test/john.png",
    professionalTitle: "React Developer",
  },
};

describe("ApplicationCard", () => {
  it("renders client variant by default", () => {
    render(<ApplicationCard application={mockApp} />);

    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("React Developer")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "John Doe" })).toHaveAttribute("src", "https://img.test/john.png");
    expect(screen.getByText("Proposed Rate: 500.00 USDC")).toBeInTheDocument();
  });

  it("falls back to the username, then to a generic label", () => {
    const { rerender } = render(
      <ApplicationCard application={{ ...mockApp, freelancer: { id: "freelancer-1", username: "johnd" } }} />
    );
    expect(screen.getByText("johnd")).toBeInTheDocument();

    rerender(<ApplicationCard application={{ ...mockApp, freelancer: { id: "freelancer-1" } }} />);
    expect(screen.getByText("Freelancer")).toBeInTheDocument();
  });

  it("renders freelancer variant with offer details and withdraw button", () => {
    const onWithdraw = vi.fn();
    render(
      <ApplicationCard
        application={mockApp}
        variant="freelancer"
        onWithdraw={onWithdraw}
      />
    );

    expect(screen.getByText("Build Marketplace Frontend")).toBeInTheDocument();
    expect(screen.getByText("Budget: 600.00 USDC")).toBeInTheDocument();
    expect(screen.getByText("Your rate: 500.00 USDC")).toBeInTheDocument();
    expect(screen.getByText("View job")).toBeInTheDocument();

    const withdrawBtn = screen.getByText("Withdraw");
    fireEvent.click(withdrawBtn);
    expect(onWithdraw).toHaveBeenCalledWith("app-1");
  });

  it.each([
    ["SHORTLISTED", "Shortlisted"],
    ["CHOSEN", "Chosen"],
    ["ON_HOLD", "On hold"],
    ["HIRED", "Hired"],
  ] as const)("renders a proposal in %s", (status, label) => {
    render(<ApplicationCard application={{ ...mockApp, status }} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
