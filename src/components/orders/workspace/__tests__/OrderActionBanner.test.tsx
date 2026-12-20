import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OrderActionBanner, type OrderActionHandlers } from "@/components/orders/workspace/OrderActionBanner";
import type { ViewerRole } from "@/lib/orders/next-step";
import type { Order } from "@/types/order.types";

const HOUR = 3_600_000;
const at = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();

function show(order: Partial<Order>, viewer: ViewerRole | null, name: string, handlers: OrderActionHandlers = {}) {
  return render(
    <OrderActionBanner
      order={{ source: "SERVICE", ...order } as Order}
      viewer={viewer}
      counterpartName={name}
      handlers={handlers}
      isProcessing={false}
    />
  );
}

describe("OrderActionBanner", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-25T10:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("client with a delivery to review", () => {
    const onReview = vi.fn();
    const order = { status: "DELIVERED", revisionsUsed: 1, reviewEndsAt: at(4 * 24 + 6) } as const;
    const { container } = show(order, "buyer", "Laura", { REVIEW_DELIVERY: onReview });
    expect(screen.getByRole("heading")).toHaveTextContent("Your move: review Delivery #2");
    expect(container).toHaveTextContent(
      "4d 6h left. If you do nothing, the payment is released to Laura automatically."
    );
    fireEvent.click(screen.getByRole("button", { name: "Approve & release" }));
    expect(onReview).toHaveBeenCalledTimes(1);
  });

  it("freelancer with work to deliver", () => {
    const order = { status: "IN_PROGRESS", deliveryDueAt: at(3 * 24 + 2) } as const;
    const { container } = show(order, "seller", "Mateo", { DELIVER: vi.fn() });
    expect(screen.getByRole("heading")).toHaveTextContent("Your move: submit the delivery");
    expect(container).toHaveTextContent("Due Nov 28, 2026 · in 3 days.");
    expect(screen.getByRole("button", { name: "Submit delivery" })).toBeEnabled();
  });

  it("freelancer waiting for the review, with no button", () => {
    const order = { status: "DELIVERED", revisionsUsed: 1, reviewEndsAt: at(4 * 24 + 6) } as const;
    const { container } = show(order, "seller", "Mateo");
    expect(screen.getByRole("heading")).toHaveTextContent("Mateo is reviewing Delivery #2");
    expect(container).toHaveTextContent("They have 4d 6h. If they don't answer, the payment is released to you.");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("says the job reopens only when the order came from one", () => {
    const order = { status: "ORDER_CREATED", paymentDueAt: at(60) } as const;
    const { container, unmount } = show({ ...order, source: "APPLICATION" }, "buyer", "Laura");
    expect(container).toHaveTextContent("2d 12h left to pay. If you don't, the order expires and the job reopens.");
    unmount();
    expect(show(order, "buyer", "Laura").container).toHaveTextContent("If you don't, the order expires.");
  });

  it("turns red under 24 hours, and says since when it is overdue", () => {
    const { unmount } = show({ status: "DELIVERED", reviewEndsAt: at(6) }, "buyer", "Laura");
    expect(screen.getByText("6h 0m left.")).toHaveClass("text-danger");
    unmount();
    show({ status: "DELIVERED", reviewEndsAt: at(-20) }, "buyer", "Laura");
    expect(screen.getByText("Overdue since Nov 24, 2026.")).toHaveClass("text-danger");
  });

  it("leaves the time out when the API sends no deadline", () => {
    const { container } = show({ status: "DELIVERED" }, "buyer", "Laura");
    expect(screen.getByRole("heading")).toHaveTextContent("Your move: review the delivery");
    expect(container).not.toHaveTextContent("left.");
  });

  it("disables an action that is not built yet", () => {
    show({ status: "DELIVERED", claimable: true }, "seller", "Mateo");
    const button = screen.getByRole("button", { name: "Claim payment" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("title", "Coming soon");
  });

  it("sends a user without their own wallet to get one, instead of failing to sign", () => {
    const onGetWallet = vi.fn();
    const onPay = vi.fn();
    render(
      <OrderActionBanner
        order={{ source: "SERVICE", status: "ORDER_CREATED" } as Order}
        viewer="buyer"
        counterpartName="Laura"
        handlers={{ PAY: onPay }}
        isProcessing={false}
        onGetWallet={onGetWallet}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Claim your wallet" }));
    expect(onGetWallet).toHaveBeenCalledTimes(1);
    expect(onPay).not.toHaveBeenCalled();
  });

  it("explains a finished order, and shows an outsider only the status", () => {
    const { unmount } = show({ status: "EXPIRED" }, "buyer", "Laura");
    expect(screen.getByRole("heading")).toHaveTextContent("Order expired");
    unmount();
    show({ status: "IN_PROGRESS", deliveryDueAt: at(50) }, null, "the client");
    expect(screen.getByRole("heading")).toHaveTextContent("In progress");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
