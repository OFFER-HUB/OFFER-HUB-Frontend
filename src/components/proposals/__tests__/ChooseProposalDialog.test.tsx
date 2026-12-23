import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ChooseProposalDialog } from "@/components/proposals/ChooseProposalDialog";
import type { Application } from "@/types/application.types";

const push = vi.fn();
const chooseApplication = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/api/applications", () => ({ chooseApplication: (...a: unknown[]) => chooseApplication(...a) }));
vi.mock("@/stores/auth-store", () => ({ useAuthStore: (pick: (s: { token: string }) => unknown) => pick({ token: "tok" }) }));
vi.mock("@/components/fees/FeeBreakdownNote", () => ({ FeeBreakdownNote: () => null }));

const PROPOSAL = {
  id: "app_1",
  proposedRate: "280.00",
  status: "PENDING",
  freelancer: { id: "usr_1", firstName: "Laura", lastName: "Méndez" },
} as Application;

const onClose = vi.fn();
const open = (extra = {}) =>
  render(<ChooseProposalDialog proposal={PROPOSAL} budget={300} deliveryDays={5} onClose={onClose} {...extra} />);
const confirm = () => fireEvent.click(screen.getByRole("button", { name: "Choose and continue to payment" }));

describe("ChooseProposalDialog", () => {
  beforeEach(() => {
    push.mockReset();
    onClose.mockReset();
    chooseApplication.mockReset().mockResolvedValue({ order: { id: "ord_9" } });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("says who, how much and what happens next", () => {
    open();
    expect(screen.getByRole("dialog", { name: "Choose Laura Méndez?" })).toBeInTheDocument();
    expect(screen.getByText("$280.00 USDC · 5 days")).toBeInTheDocument();
    expect(
      screen.getByText("You'll have 72 hours to lock the payment. Other proposals are kept on hold until then.")
    ).toBeInTheDocument();
  });

  it("uses the job budget when the proposal has no rate, and leaves out a missing delivery time", () => {
    open({ proposal: { ...PROPOSAL, proposedRate: undefined }, deliveryDays: null });
    expect(screen.getByText("$300.00 USDC")).toBeInTheDocument();
  });

  it("starts with the focus on Cancel, and Escape closes it", () => {
    open();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("opens the new order", async () => {
    open();
    confirm();
    expect(screen.getByRole("button", { name: /Choosing…/ })).toBeDisabled();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/app/orders/ord_9"));
  });

  it("stays open with the reason when it fails", async () => {
    chooseApplication.mockRejectedValue(Object.assign(new Error("x"), { status: 409, code: "OFFER_NOT_OPEN" }));
    open();
    confirm();
    expect(await screen.findByRole("alert")).toHaveTextContent("This job already has a chosen proposal.");
    expect(onClose).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});

describe("ChooseProposalDialog on a job paid in milestones", () => {
  beforeEach(() => {
    push.mockReset();
    chooseApplication.mockReset();
  });

  it("warns before choosing a proposal at another price than the budget", () => {
    open({ hasMilestones: true });
    expect(screen.getByText(/This job is paid in milestones, but this proposal's price differs/)).toBeInTheDocument();
  });

  it("says nothing when the proposal asks for the budget", () => {
    open({ hasMilestones: true, proposal: { ...PROPOSAL, proposedRate: "300.00" } });
    expect(screen.queryByText(/paid in milestones/)).not.toBeInTheDocument();
  });

  it("when the API left the milestones out, tells the client before opening the order", async () => {
    chooseApplication.mockResolvedValue({ order: { id: "ord_9" }, milestonesDropped: true });
    open({ hasMilestones: true });
    confirm();
    expect(
      await screen.findByText(
        "Proposal chosen. Its price differs from the job budget, so the order is paid in one release instead of milestones."
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/This job is paid in milestones/)).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Go to the order" }));
    expect(push).toHaveBeenCalledWith("/app/orders/ord_9");
  });
});
