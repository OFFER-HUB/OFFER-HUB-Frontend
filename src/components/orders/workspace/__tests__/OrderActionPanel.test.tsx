import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OrderActionPanel } from "@/components/orders/workspace/OrderActionPanel";
import { ORDER_PANELS, type ActionCode, type PanelViewer } from "@/constants/order-panels";
import type { PanelState } from "@/lib/orders/panel-state";
import type { Order, OrderStatus } from "@/types/order.types";

const SCOPE = { deliverables: [], acceptanceCriteria: [], revisionsIncluded: 2, reviewDays: 5, deliveryDays: 7, createdAt: "2026-01-01T00:00:00.000Z" };
const NOW = new Date("2026-11-25T10:00:00Z");
const at = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000).toISOString();

const ALL: ActionCode[] = [
  "LOCK_PAYMENT", "RETRY_FUNDING", "CANCEL_ORDER", "SUBMIT_DELIVERY", "APPROVE_RELEASE", "REQUEST_CHANGES",
  "REQUEST_REFUND", "OPEN_DISPUTE", "CLAIM_PAYMENT", "CANCEL_LATE", "RESPOND_DISPUTE", "MESSAGE", "WITHDRAW",
  "LEAVE_REVIEW", "VIEW_RECEIPT",
];

const BASE: Partial<Order> = {
  id: "ord_1",
  amount: "300.00",
  source: "APPLICATION",
  createdAt: at(-100),
  updatedAt: at(-1),
  feeBreakdown: { payoutAmount: "285.00" } as Order["feeBreakdown"],
};

const DELIVERED = { revisionsUsed: 1, scope: SCOPE, reviewEndsAt: at(102) };

/** One order for every state. */
const ORDERS: Record<PanelState, Partial<Order>> = {
  AWAITING_PAYMENT: { status: "ORDER_CREATED", paymentDueAt: at(60) },
  SECURING_FUNDS: { status: "ESCROW_FUNDING", fundingStalled: true },
  IN_PROGRESS: { status: "IN_PROGRESS", deliveryDueAt: at(74) },
  LATE: { status: "IN_PROGRESS", late: true, deliveryDueAt: at(-30) },
  IN_REVIEW: { status: "DELIVERED", ...DELIVERED },
  READY_TO_CLAIM: { status: "DELIVERED", ...DELIVERED, claimable: true, reviewEndsAt: at(-1) },
  CHANGES_REQUESTED: { status: "REVISION_REQUESTED", ...DELIVERED, revisionDueAt: at(48) },
  IN_DISPUTE: {
    status: "DISPUTED",
    dispute: { id: "dsp_1", status: "OPEN", openedBy: "BUYER", responseDueAt: at(96), evidenceClosesAt: at(168) },
  },
  RELEASING: { status: "RELEASE_REQUESTED" },
  REFUNDING: { status: "REFUND_REQUESTED" },
  COMPLETED: { status: "COMPLETED" },
  REFUNDED: { status: "REFUNDED" },
  CANCELLED: { status: "CANCELLED" },
  EXPIRED: { status: "EXPIRED" },
};

interface Options {
  available?: ActionCode[];
  needsWallet?: boolean;
  isProcessing?: boolean;
  processingAction?: ActionCode;
  hasError?: boolean;
}

function show(order: Partial<Order>, viewer: PanelViewer, { available = ALL, ...options }: Options = {}) {
  const onAction = vi.fn();
  const onRefresh = vi.fn();
  render(
    <OrderActionPanel
      order={{ ...BASE, ...order } as Order}
      viewer={viewer}
      counterpartName={viewer === "client" ? "Laura" : "Mateo"}
      onAction={onAction}
      available={new Set(available)}
      isProcessing={false}
      onRefresh={onRefresh}
      {...options}
    />
  );
  const panel = screen.getByRole("region");
  return { onAction, onRefresh, panel, buttons: within(panel).queryAllByRole("button").map((b) => b.textContent) };
}

describe("OrderActionPanel", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  describe.each(Object.keys(ORDER_PANELS) as PanelState[])("%s", (state) => {
    it.each(["client", "freelancer"] as const)("%s", (viewer) => {
      const { panel, buttons } = show(ORDERS[state], viewer);
      const [title, body] = [panel.querySelector("h2"), panel.querySelector("p")].map((el) => el?.textContent);
      expect({ title, body, buttons }).toMatchSnapshot();
    });
  });

  it("every button sends its own code", () => {
    const { onAction, buttons } = show(ORDERS.IN_REVIEW, "client");
    expect(buttons).toEqual(["Approve & release $300", "Request changes · 1 left", "Open a dispute"]);
    for (const name of buttons) fireEvent.click(screen.getByRole("button", { name: name ?? "" }));
    expect(onAction.mock.calls).toEqual([["APPROVE_RELEASE"], ["REQUEST_CHANGES"], ["OPEN_DISPUTE"]]);
  });

  it("offers a refund only while nothing was delivered", () => {
    expect(show(ORDERS.IN_PROGRESS, "client").buttons).toContain("Request a refund");
  });

  it.each<[string, Partial<Order>]>([
    ["in review", ORDERS.IN_REVIEW],
    ["changes requested", ORDERS.CHANGES_REQUESTED],
    ["late with a finished milestone", { ...ORDERS.LATE, milestones: [{ status: "COMPLETED" }] as Order["milestones"] }],
  ])("never offers a refund after a delivery: %s", (_name, order) => {
    const { buttons } = show(order, "client");
    expect(buttons.join()).not.toMatch(/refund/i);
    expect(buttons).toContain("Open a dispute");
  });

  it("no rounds left: no Request changes, and it says why", () => {
    const { panel, buttons } = show({ ...ORDERS.IN_REVIEW, revisionsUsed: 2 }, "client");
    expect(buttons).toEqual(["Approve & release $300", "Open a dispute"]);
    expect(panel).toHaveTextContent("No change rounds left — approve or open a dispute.");
  });

  it("only lets a stalled funding be cancelled", () => {
    expect(show({ ...ORDERS.SECURING_FUNDS, fundingStalled: false }, "client").buttons).toEqual(["Retry step 2 of 2"]);
  });

  it("while the contract is being created, the client can continue", () => {
    expect(show({ ...ORDERS.SECURING_FUNDS, status: "ESCROW_CREATING", fundingStalled: false }, "client").buttons).toEqual(["Continue"]);
  });

  it("once the contract exists, only locking the payment is left", () => {
    const { panel } = show(ORDERS.SECURING_FUNDS, "client");
    expect(panel).toHaveTextContent("Finish locking the payment");
    expect(panel).toHaveTextContent("The contract was created, but the payment wasn't locked yet.");
  });

  it("waiting for payment, the client pays the whole amount in one action", () => {
    const { panel, buttons } = show(ORDERS.AWAITING_PAYMENT, "client");
    expect(buttons[0]).toBe("Pay $300.00 USDC");
    expect(panel).toHaveTextContent("gets paid only when you approve or the review window ends.");
    expect(panel).toHaveTextContent("You'll confirm 2 steps in your wallet.");
  });

  it("leaves out actions whose flow does not exist", () => {
    expect(show(ORDERS.IN_REVIEW, "client", { available: ["APPROVE_RELEASE"] }).buttons).toEqual([
      "Approve & release $300",
    ]);
  });

  it("does not promise a claim there is no button for", () => {
    const { panel } = show(ORDERS.READY_TO_CLAIM, "freelancer", { available: ["MESSAGE"] });
    expect(panel).not.toHaveTextContent("One signature");
    expect(panel).toHaveTextContent("Mateo can still approve the payment.");
  });

  it("without their own wallet, the next step is to get one", () => {
    const { panel, onAction, buttons } = show(ORDERS.IN_REVIEW, "client", { needsWallet: true });
    expect(panel).toHaveTextContent("You need your own wallet to sign this step.");
    expect(buttons).toEqual(["Claim your wallet", "Request changes · 1 left"]);
    fireEvent.click(screen.getByRole("button", { name: "Claim your wallet" }));
    expect(onAction).toHaveBeenCalledWith("CLAIM_WALLET");
  });

  it("while one action runs, it shows the spinner and the rest wait", () => {
    show(ORDERS.IN_REVIEW, "client", { isProcessing: true, processingAction: "APPROVE_RELEASE" });
    expect(screen.getByRole("button", { name: /Approve/ })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Open a dispute" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Open a dispute" })).not.toHaveAttribute("aria-busy");
  });

  it("says when the last action failed", () => {
    expect(show(ORDERS.IN_REVIEW, "client", { hasError: true }).panel).toHaveTextContent("Something went wrong. Try again.");
  });

  it("does not say the freelancer was paid when a dispute decided the money", () => {
    const { panel } = show({ status: "COMPLETED", dispute: { id: "d", status: "RESOLVED", openedBy: "BUYER" } }, "client");
    expect(panel).toHaveTextContent("The dispute was resolved and the payment was settled.");
    expect(panel).not.toHaveTextContent("$300");
  });

  it("only asks the side that did not open the dispute to respond", () => {
    expect(show(ORDERS.IN_DISPUTE, "client").buttons).toEqual(["View the dispute"]);
  });

  it("starts the title with a capital when the person has no name", () => {
    render(
      <OrderActionPanel
        order={{ ...BASE, status: "IN_PROGRESS" } as Order}
        viewer="client"
        counterpartName="the freelancer"
        onAction={vi.fn()}
        available={new Set()}
        isProcessing={false}
        onRefresh={vi.fn()}
      />
    );
    expect(screen.getByRole("heading")).toHaveTextContent("The freelancer is working on it");
  });

  it("a status it does not know offers to refresh", () => {
    const { onRefresh, panel } = show({ status: "NEW_STATUS" as OrderStatus }, "client");
    expect(panel).toHaveTextContent("Updating…");
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });
});
