import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BuyerActionPanel } from "@/components/orders/BuyerActionPanel";

const noop = () => {};

const BASE_PROPS = {
  isWorkCompleted: false,
  isProcessing: false,
  onConfirmOrder: noop,
  onCancelOrder: noop,
  onStartSecurePayment: noop,
  onSignFundEscrow: noop,
  onRequestRelease: noop,
  onRequestDispute: noop,
  onRequestRefund: noop,
};

// ── ORDER_CREATED ─────────────────────────────────────────────────────────────

describe("BuyerActionPanel — ORDER_CREATED (custodial)", () => {
  it("shows 'Confirm Order' and not 'Lock Funds in Escrow'", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="ORDER_CREATED" />);
    expect(screen.getByRole("button", { name: /confirm order/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /lock funds/i })).toBeNull();
  });

  it("calls onConfirmOrder when 'Confirm Order' is clicked", async () => {
    const onConfirmOrder = vi.fn();
    render(<BuyerActionPanel {...BASE_PROPS} status="ORDER_CREATED" onConfirmOrder={onConfirmOrder} />);
    await userEvent.click(screen.getByRole("button", { name: /confirm order/i }));
    expect(onConfirmOrder).toHaveBeenCalledOnce();
  });

  it("shows 'Cancel Order' button", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="ORDER_CREATED" />);
    expect(screen.getByRole("button", { name: /cancel order/i })).toBeInTheDocument();
  });
});

describe("BuyerActionPanel — ORDER_CREATED (external wallet / non-custodial)", () => {
  it("shows 'Lock Funds in Escrow' and not 'Confirm Order'", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="ORDER_CREATED" isExternalWallet />);
    expect(screen.getByRole("button", { name: /lock funds in escrow/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /confirm order/i })).toBeNull();
  });

  it("calls onStartSecurePayment (not onConfirmOrder) when clicked", async () => {
    const onStartSecurePayment = vi.fn();
    const onConfirmOrder = vi.fn();
    render(
      <BuyerActionPanel
        {...BASE_PROPS}
        status="ORDER_CREATED"
        isExternalWallet
        onStartSecurePayment={onStartSecurePayment}
        onConfirmOrder={onConfirmOrder}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: /lock funds in escrow/i }));
    expect(onStartSecurePayment).toHaveBeenCalledOnce();
    expect(onConfirmOrder).not.toHaveBeenCalled();
  });

  it("still shows 'Cancel Order' button", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="ORDER_CREATED" isExternalWallet />);
    expect(screen.getByRole("button", { name: /cancel order/i })).toBeInTheDocument();
  });
});

// ── FUNDS_RESERVED ────────────────────────────────────────────────────────────

describe("BuyerActionPanel — FUNDS_RESERVED", () => {
  it("shows 'Start Secure Payment'", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="FUNDS_RESERVED" />);
    expect(screen.getByRole("button", { name: /start secure payment/i })).toBeInTheDocument();
  });
});

// ── ESCROW_CREATING ───────────────────────────────────────────────────────────

describe("BuyerActionPanel — ESCROW_CREATING", () => {
  it("shows a processing message and no action button", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="ESCROW_CREATING" />);
    expect(screen.getByText(/creating escrow contract/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /sign/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /try again/i })).toBeNull();
  });

  it("lets an external-wallet buyer try again when the signature never happened", async () => {
    const onStartSecurePayment = vi.fn();
    render(
      <BuyerActionPanel
        {...BASE_PROPS}
        status="ESCROW_CREATING"
        isExternalWallet
        onStartSecurePayment={onStartSecurePayment}
      />
    );
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onStartSecurePayment).toHaveBeenCalledTimes(1);
  });
});

// ── ESCROW_FUNDING ────────────────────────────────────────────────────────────

describe("BuyerActionPanel — ESCROW_FUNDING (custodial)", () => {
  it("shows a processing spinner and no action button", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="ESCROW_FUNDING" />);
    expect(screen.getByText(/funding escrow/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /sign fund/i })).toBeNull();
  });
});

describe("BuyerActionPanel — ESCROW_FUNDING (external wallet / non-custodial)", () => {
  it("shows 'Sign Fund Transaction' button", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="ESCROW_FUNDING" isExternalWallet />);
    expect(screen.getByRole("button", { name: /sign fund transaction/i })).toBeInTheDocument();
  });

  it("calls onSignFundEscrow when clicked", async () => {
    const onSignFundEscrow = vi.fn();
    render(
      <BuyerActionPanel {...BASE_PROPS} status="ESCROW_FUNDING" isExternalWallet onSignFundEscrow={onSignFundEscrow} />
    );
    await userEvent.click(screen.getByRole("button", { name: /sign fund transaction/i }));
    expect(onSignFundEscrow).toHaveBeenCalledOnce();
  });

  it("disables the button while isProcessing is true", () => {
    render(
      <BuyerActionPanel
        {...BASE_PROPS}
        status="ESCROW_FUNDING"
        isExternalWallet
        isProcessing
      />
    );
    expect(screen.getByRole("button", { name: /sign fund transaction|processing/i })).toBeDisabled();
  });
});

// ── IN_PROGRESS ───────────────────────────────────────────────────────────────

describe("BuyerActionPanel — IN_PROGRESS (nothing delivered yet)", () => {
  it("offers Release / Request Refund / Open Dispute as equal quick actions", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" />);
    expect(screen.getByRole("button", { name: /release funds/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /request refund/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open dispute/i })).toBeInTheDocument();
    expect(screen.getByText(/payment secured in escrow/i)).toBeInTheDocument();
  });

  it("calls onRequestRefund directly — pre-delivery refund stays low-friction", async () => {
    const onRequestRefund = vi.fn();
    render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" onRequestRefund={onRequestRefund} />);
    await userEvent.click(screen.getByRole("button", { name: /request refund/i }));
    expect(onRequestRefund).toHaveBeenCalledTimes(1);
  });

  it("drops the one-click refund once a milestone is completed (backend would answer REFUND_REQUIRES_DISPUTE)", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" refundRequiresDispute />);
    expect(screen.queryByRole("button", { name: /request refund/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /release funds/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open dispute/i })).toBeInTheDocument();
    expect(screen.getByText(/milestone has already been completed/i)).toBeInTheDocument();
  });
  it("calls onRequestRelease when 'Release Funds' is clicked", async () => {
    const onRequestRelease = vi.fn();
    render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" onRequestRelease={onRequestRelease} />);
    await userEvent.click(screen.getByRole("button", { name: /release funds/i }));
    expect(onRequestRelease).toHaveBeenCalledTimes(1);
  });

  it("calls onRequestDispute when 'Open Dispute' is clicked", async () => {
    const onRequestDispute = vi.fn();
    render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" onRequestDispute={onRequestDispute} />);
    await userEvent.click(screen.getByRole("button", { name: /open dispute/i }));
    expect(onRequestDispute).toHaveBeenCalledTimes(1);
  });
});

describe("BuyerActionPanel — DELIVERED", () => {
  it("keeps Release Funds as the direct action and removes Request Refund", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="DELIVERED" amount="150" />);
    expect(screen.getByRole("button", { name: /release funds · \$150\.00 usd/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /request refund/i })).not.toBeInTheDocument();
    expect(screen.getByText(/deliverables ready for review/i)).toBeInTheDocument();
  });

  it("never shows 'Request Refund' even if refundRequiresDispute is explicitly false", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="DELIVERED" refundRequiresDispute={false} />);
    expect(screen.queryByRole("button", { name: /request refund/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /release funds/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open dispute/i })).toBeInTheDocument();
  });

  it("still lets the buyer escalate through Open Dispute", async () => {
    const onRequestDispute = vi.fn();
    render(<BuyerActionPanel {...BASE_PROPS} status="DELIVERED" onRequestDispute={onRequestDispute} />);
    await userEvent.click(screen.getByRole("button", { name: /open dispute/i }));
    expect(onRequestDispute).toHaveBeenCalledTimes(1);
  });

  it("explains that refunds on delivered work go through a dispute", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="DELIVERED" />);
    expect(screen.getByText(/refunds on delivered work are decided through a dispute/i)).toBeInTheDocument();
  });

  it("calls onRequestRelease when Release Funds is clicked", async () => {
    const onRequestRelease = vi.fn();
    render(<BuyerActionPanel {...BASE_PROPS} status="DELIVERED" onRequestRelease={onRequestRelease} />);
    await userEvent.click(screen.getByRole("button", { name: /release funds/i }));
    expect(onRequestRelease).toHaveBeenCalledTimes(1);
  });

  it("treats a legacy IN_PROGRESS order flagged completedBySeller the same as DELIVERED", () => {
    // Orders delivered before DELIVERED existed as a status only carry the metadata flag.
    render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" isWorkCompleted />);
    expect(screen.queryByRole("button", { name: /request refund/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /release funds/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open dispute/i })).toBeInTheDocument();
  });
});

describe("BuyerActionPanel — IN_PROGRESS vs DELIVERED action comparison (#448)", () => {
  it("contrasts pre-delivery 3-action grid with post-delivery review action hierarchy", () => {
    const { unmount } = render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" amount="200" />);
    expect(screen.getByRole("button", { name: /release funds/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /request refund/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open dispute/i })).toBeInTheDocument();
    expect(screen.getByText(/payment secured in escrow/i)).toBeInTheDocument();
    unmount();

    render(<BuyerActionPanel {...BASE_PROPS} status="DELIVERED" amount="200" />);
    expect(screen.getByRole("button", { name: /release funds · \$200\.00 usd/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /request refund/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open dispute/i })).toBeInTheDocument();
    expect(screen.getByText(/deliverables ready for review/i)).toBeInTheDocument();
  });

  it("handles transition when a milestone is completed before delivery vs full delivery", () => {
    // In progress with milestone completed: refund button hidden, explanation shown
    const { unmount } = render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" refundRequiresDispute />);
    expect(screen.queryByRole("button", { name: /request refund/i })).not.toBeInTheDocument();
    expect(screen.getByText(/milestone has already been completed/i)).toBeInTheDocument();
    unmount();

    // Delivered: refund button hidden, delivered dispute explanation shown
    render(<BuyerActionPanel {...BASE_PROPS} status="DELIVERED" />);
    expect(screen.queryByRole("button", { name: /request refund/i })).not.toBeInTheDocument();
    expect(screen.getByText(/refunds on delivered work are decided through a dispute/i)).toBeInTheDocument();
  });
});

// ── IN_PROGRESS with an external wallet ───────────────────────────────────────

describe("BuyerActionPanel — release waits for delivery (external wallet)", () => {
  it("hides Release Funds until the freelancer delivers, and says why", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" isExternalWallet isWorkCompleted={false} />);
    expect(screen.queryByRole("button", { name: /release funds/i })).toBeNull();
    expect(screen.getByText(/release unlocks after delivery/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /request refund/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /open dispute/i })).toBeInTheDocument();
  });

  it("offers Release Funds once the freelancer has delivered", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" isExternalWallet isWorkCompleted />);
    expect(screen.getByRole("button", { name: /release funds/i })).toBeInTheDocument();
    expect(screen.queryByText(/release unlocks after delivery/i)).toBeNull();
  });

  it("keeps the early release for a buyer without an external wallet", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="IN_PROGRESS" isWorkCompleted={false} />);
    expect(screen.getByRole("button", { name: /release funds/i })).toBeInTheDocument();
  });
});

// ── Readability ───────────────────────────────────────────────────────────────

describe("BuyerActionPanel — money rules are body text", () => {
  it("shows the refund and dispute rule at body size once delivered", () => {
    render(<BuyerActionPanel {...BASE_PROPS} status="DELIVERED" isWorkCompleted />);
    expect(screen.getByText(/refunds on delivered work are decided through a\s+dispute/i)).toHaveClass(
      "text-body",
      "text-text-primary"
    );
  });
});
