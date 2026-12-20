import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, act, fireEvent } from "@testing-library/react";
import { PayoutStatusCard } from "@/components/payout/PayoutStatusCard";

const mockGetPayoutStatus = vi.fn();
const mockRetryPayout = vi.fn();

vi.mock("@/lib/api/orders", () => ({
  getPayoutStatus: (...args: unknown[]) => mockGetPayoutStatus(...args),
}));

vi.mock("@/lib/api/payout", () => ({
  retryPayout: (...args: unknown[]) => mockRetryPayout(...args),
}));

vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector: (s: { token: string | null }) => unknown) => selector({ token: "jwt-token" }),
}));

const mockStart = vi.fn();
vi.mock("@/components/signing/SigningFlowProvider", () => ({ useSigningFlow: () => ({ start: mockStart }) }));

const PENDING_PAYOUT = {
  id: "pay_1",
  userId: "usr_1",
  orderId: "order_1",
  bankAccountId: "ba_1",
  blindpayPayoutId: null,
  corridor: "MX/SPEI_BITSO",
  status: "PENDING",
  usdcAmount: "100.00",
  fiatAmount: null,
  fiatCurrency: "MXN",
  exchangeRate: null,
  failureReason: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  mockStart.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("PayoutStatusCard", () => {
  it("shows the corridor label and Pending step for a fresh payout", async () => {
    mockGetPayoutStatus.mockResolvedValue(PENDING_PAYOUT);
    render(<PayoutStatusCard orderId="order_1" />);

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText("Mexico — SPEI")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
  });

  it("shows a visible 'preparing' state (not a blank gap) while the payout row does not exist yet (404), then keeps polling", async () => {
    const notFound = Object.assign(new Error("No payout found"), { status: 404 });
    mockGetPayoutStatus.mockRejectedValueOnce(notFound).mockResolvedValueOnce(PENDING_PAYOUT);

    const { container } = render(<PayoutStatusCard orderId="order_1" />);

    await act(async () => {
      await Promise.resolve();
    });
    // The card must render *something* here — a 404 used to make the
    // component return null, leaving a blank gap that read as broken.
    expect(container).not.toBeEmptyDOMElement();
    expect(screen.getByText("Preparing your payout...")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Pending")).toBeInTheDocument();
  });

  it("polls every 5s while PROCESSING and stops once COMPLETED", async () => {
    mockGetPayoutStatus
      .mockResolvedValueOnce({ ...PENDING_PAYOUT, status: "PROCESSING" })
      .mockResolvedValueOnce({ ...PENDING_PAYOUT, status: "COMPLETED", fiatAmount: "1850.00" });

    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(2);
    expect(screen.getByText(/deposited to your bank account/)).toBeInTheDocument();

    // Stopped: no further calls even after another interval elapses.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });
    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(2);
  });

  it("shows the failure reason and a Contact Support link on FAILED, and stops polling", async () => {
    mockGetPayoutStatus.mockResolvedValue({
      ...PENDING_PAYOUT,
      status: "FAILED",
      failureReason: "BlindPay rejected the destination account",
    });

    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText("BlindPay rejected the destination account")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Contact Support/ })).toHaveAttribute("href", "/app/chat");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });
    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(1);
  });

  it("does not offer Retry when the amount is outside what a bank payout accepts, and says the funds are safe", async () => {
    mockGetPayoutStatus.mockResolvedValue({
      ...PENDING_PAYOUT,
      status: "FAILED",
      usdcAmount: "5.00",
      retryable: false,
      failureReason:
        "Bank payouts must be between $10 and $10,000. This order is $5.00, so it cannot be sent to a bank account. Your USDC is safe in your own wallet.",
    });

    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText(/between \$10 and \$10,000/)).toBeInTheDocument();
    expect(screen.getByText(/the USDC is in your wallet/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Retry Payout/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Contact Support/ })).toBeInTheDocument();
  });

  it("on REFUNDED, says the USDC is back in the wallet and offers Retry and a link to the bank account", async () => {
    mockGetPayoutStatus.mockResolvedValue({
      ...PENDING_PAYOUT,
      status: "REFUNDED",
      usdcAmount: "12.00",
      retryable: true,
      failureReason:
        "The bank (via Nvio Pagos) rejected the transfer. Your USDC was returned to your wallet. Check your bank account details and retry.",
    });

    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText(/rejected the transfer/)).toBeInTheDocument();
    expect(screen.getByText(/Your USDC is back in your wallet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Retry Payout/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Check bank account/ })).toHaveAttribute("href", "/app/settings");
    expect(screen.queryByText(/Our team will reach out/)).toBeNull();
  });

  it("offers Retry Payout on FAILED, re-resolving the seller's bank account server-side instead of resigning a stale one", async () => {
    // Reported live: a seller stuck on a broken bank account (e.g. BlindPay
    // rejected registration) had no way to retry after fixing it — the old
    // "Retry & Sign" button just resumed client-signing against whatever
    // bank account was frozen on the payout at its first failed attempt.
    mockGetPayoutStatus
      .mockResolvedValueOnce({
        ...PENDING_PAYOUT,
        status: "FAILED",
        failureReason: "internal_error",
      })
      .mockResolvedValueOnce({ ...PENDING_PAYOUT, status: "PENDING" });
    mockRetryPayout.mockResolvedValue(undefined);

    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.queryByRole("button", { name: /Retry & Sign/ })).not.toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Retry Payout/ }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockRetryPayout).toHaveBeenCalledWith("jwt-token", "order_1");
    expect(mockStart).not.toHaveBeenCalled();
    // Polling had stopped on FAILED — a successful retry must restart it.
    expect(screen.getByText("Pending")).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(3);
  });

  it("shows an inline error on the retry button when the retry itself fails, and does not lose the failure reason", async () => {
    mockGetPayoutStatus.mockResolvedValue({
      ...PENDING_PAYOUT,
      status: "FAILED",
      failureReason: "internal_error",
    });
    mockRetryPayout.mockRejectedValue(new Error("Seller has no active primary wallet"));

    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Retry Payout/ }));
      await Promise.resolve();
    });

    expect(screen.getByText("Seller has no active primary wallet")).toBeInTheDocument();
    expect(screen.getByText("internal_error")).toBeInTheDocument();
  });

  it("shows an inline error and stops polling on a non-404 failure", async () => {
    mockGetPayoutStatus.mockRejectedValue(new Error("Network error"));

    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByText("Network error")).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });
    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(1);
  });

  it("shows a Sign & Send CTA with the quoted fiat amount for AWAITING_SIGNATURE", async () => {
    mockGetPayoutStatus.mockResolvedValue({ ...PENDING_PAYOUT, status: "AWAITING_SIGNATURE" });
    const quote = { fiatAmount: "1850.00", fiatCurrency: "MXN", expiresAt: Date.now() + 90_000 };

    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole("button", { name: /Sign & Send/ }));
    act(() => mockStart.mock.calls[0][1].input.onQuote(quote));

    expect(screen.getByText("Your signature is needed")).toBeInTheDocument();
    expect(screen.getByText("Arrives at your bank (est.)").nextElementSibling?.textContent).toBe("MX$1,850.00");
    expect(screen.getByText(/Quote valid for/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sign & Send/ })).toBeInTheDocument();
  });

  it("shows what is sent, the rate and the BlindPay fee before the seller signs", async () => {
    mockGetPayoutStatus.mockResolvedValue({
      ...PENDING_PAYOUT,
      status: "AWAITING_SIGNATURE",
      usdcAmount: "11.36",
      fiatAmount: "204.48",
      exchangeRate: "18.0000",
    });
    const quote = { usdcAmount: "11.36", fiatAmount: "204.48", fiatCurrency: "MXN", exchangeRate: "18.0000", blindpayFeeUsd: "0.25", expiresAt: Date.now() + 90_000 };

    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole("button", { name: /Sign & Send/ }));
    act(() => mockStart.mock.calls[0][1].input.onQuote(quote));

    const value = (label: string) => screen.getByText(label).nextElementSibling?.textContent;
    expect(value("You send")).toBe("$11.36 USDC");
    expect(value("BlindPay fee")).toBe("$0.25 USDC");
    expect(value("Exchange rate")).toBe("1 USDC = 18.00 MXN");
    expect(value("Arrives at your bank (est.)")).toBe("MX$204.48");
  });

  it("starts the payout flow, and reads the payout again when it ends", async () => {
    mockGetPayoutStatus.mockResolvedValue({ ...PENDING_PAYOUT, status: "AWAITING_SIGNATURE" });
    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.click(screen.getByRole("button", { name: /Sign & Send/ }));
    const [flow, options] = mockStart.mock.calls[0];
    expect(flow.id).toBe("payout");
    expect(options).toMatchObject({ orderId: "order_1", callerRole: "seller" });

    await act(async () => options.onDone([]));
    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(2);
  });

  it("says why when the flow can't start", async () => {
    mockGetPayoutStatus.mockResolvedValue({ ...PENDING_PAYOUT, status: "AWAITING_SIGNATURE" });
    mockStart.mockRejectedValue(new Error("Claim it with your own wallet"));
    render(<PayoutStatusCard orderId="order_1" />);
    await act(async () => {
      await Promise.resolve();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Sign & Send/ }));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Claim it with your own wallet");
  });

  it("clears the interval on unmount", async () => {
    mockGetPayoutStatus.mockResolvedValue(PENDING_PAYOUT);
    const { unmount } = render(<PayoutStatusCard orderId="order_1" />);

    await act(async () => {
      await Promise.resolve();
    });
    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(20000);
    });
    expect(mockGetPayoutStatus).toHaveBeenCalledTimes(1);
  });
});
