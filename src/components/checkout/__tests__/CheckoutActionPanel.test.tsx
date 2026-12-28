import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CheckoutActionPanel } from "@/components/checkout/CheckoutActionPanel";
import { useAuthStore } from "@/stores/auth-store";
import type { Order } from "@/types/order.types";

const ACCOUNT = "GACCOUNT00000000000000000000000000000000000000000000WXYZ";
const mocks = vi.hoisted(() => ({
  address: null as string | null,
  balance: { balances: null as unknown, isUnfunded: false, error: null as string | null, refresh: vi.fn() },
  enable: vi.fn(),
}));

vi.mock("@/hooks/use-wallet-kit", () => ({ useWalletKit: () => ({ address: mocks.address, networkPassphrase: "Test" }) }));
vi.mock("@/hooks/useWalletBalance", () => ({ useWalletBalance: () => mocks.balance }));
vi.mock("@/hooks/useUsdcTrustline", () => ({ useUsdcTrustline: () => ({ state: "idle", enable: mocks.enable, error: null }) }));
vi.mock("@/components/wallet/WalletConnectModal", () => ({
  WalletConnectModal: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div role="dialog" aria-label="Connect a wallet" /> : null),
}));
vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

const order = {
  id: "ord_1",
  buyerId: "usr_b",
  sellerId: "usr_s",
  title: "Logo",
  amount: "280.00",
  status: "ORDER_CREATED",
  paymentDueAt: new Date(Date.now() + 48 * 3_600_000).toISOString(),
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  feeBreakdown: {
    currency: "USDC",
    gross: "280.00",
    platformFeePercent: 5,
    trustlessWorkFeePercent: 0.1,
    platformFee: "14.00",
    trustlessWorkFee: "0.28",
    totalFees: "14.28",
    netReceived: "265.72",
    payoutAmount: "265.72",
  },
} as Order;

const usdc = (balance: string, hasTrustline = true) => ({
  xlm: { code: "XLM", balance: "5", hasTrustline: true },
  usdc: { code: "USDC", balance, hasTrustline },
});

const onAction = vi.fn();
function renderPanel(): void {
  render(
    <CheckoutActionPanel
      order={order}
      viewer="client"
      counterpartName="Laura"
      onAction={onAction}
      available={new Set(["LOCK_PAYMENT", "CANCEL_ORDER"])}
      isProcessing={false}
      onRefresh={() => {}}
    />
  );
}
const pay = (): HTMLElement => screen.getByRole("button", { name: "Pay $280.00 USDC" });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.address = ACCOUNT;
  mocks.balance.balances = usdc("500.0000000");
  mocks.balance.isUnfunded = false;
  mocks.balance.error = null;
  useAuthStore.setState({ user: { id: "usr_b", wallet: { id: "w", publicKey: ACCOUNT, type: "EXTERNAL" } } as never });
});

describe("CheckoutActionPanel", () => {
  it("shows what the client pays, the fees, what Laura receives and by when", () => {
    renderPanel();
    const summary = screen.getByLabelText("Payment summary");
    expect(summary).toHaveTextContent("Order price$280.00 USDC");
    expect(summary).toHaveTextContent("Fees (paid from the freelancer's share)$14.00 USDC platform · $0.28 USDC contract");
    expect(summary).toHaveTextContent("Laura receives$265.72 USDC");
    expect(summary).toHaveTextContent("Pay by");
    expect(screen.getByText(/Laura gets paid only when you approve or the review window ends/)).toBeInTheDocument();
  });

  it("a ready wallet can pay in one action", () => {
    renderPanel();
    expect(screen.getByText("Your wallet is ready.")).toBeInTheDocument();
    fireEvent.click(pay());
    expect(onAction).toHaveBeenCalledWith("LOCK_PAYMENT");
  });

  it("not enough USDC: Pay is off, says why, and links to add funds", () => {
    mocks.balance.balances = usdc("100.0000000");
    renderPanel();
    expect(pay()).toBeDisabled();
    const group = screen.getByRole("group", { name: "Your wallet" });
    expect(group).toHaveTextContent("You need $280.00 USDC. Your wallet has $100.00 USDC.");
    expect(within(group).getByRole("link", { name: "Add USDC" })).toHaveAttribute("href", "/app/wallet");
    expect(pay()).toHaveAttribute("aria-describedby", expect.stringContaining(group.id));
  });

  it("USDC not enabled: Enable USDC signs the trustline", () => {
    mocks.balance.balances = usdc("0", false);
    renderPanel();
    expect(pay()).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Enable USDC" }));
    expect(mocks.enable).toHaveBeenCalledOnce();
  });

  it("another wallet connected: names the account's and offers to switch", () => {
    mocks.address = "GOTHER";
    renderPanel();
    expect(screen.getByText("Connect GACC…WXYZ, the wallet linked to your account.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Switch wallet" }));
    expect(screen.getByRole("dialog", { name: "Connect a wallet" })).toBeInTheDocument();
  });

  it("no wallet connected: Connect wallet", () => {
    mocks.address = null;
    renderPanel();
    expect(pay()).toBeDisabled();
    expect(screen.getByText("Connect your wallet to pay.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeInTheDocument();
  });

  it("an account not on Stellar yet links to how to add XLM", () => {
    mocks.balance.isUnfunded = true;
    mocks.balance.balances = usdc("0", false);
    renderPanel();
    expect(screen.getByText("Your wallet needs at least 1 XLM to be activated on Stellar.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "How to add XLM" })).toHaveAttribute("target", "_blank");
  });

  it("Stellar RPC down: says so and still lets the client pay", () => {
    mocks.balance.balances = null;
    mocks.balance.error = "Could not reach Stellar RPC.";
    renderPanel();
    expect(screen.getByText(/We couldn't check your wallet's balance/)).toBeInTheDocument();
    expect(pay()).toBeEnabled();
  });

  it("keeps Pay off while the wallet is checked", () => {
    mocks.balance.balances = null;
    renderPanel();
    expect(screen.getByText("Checking your wallet…")).toBeInTheDocument();
    expect(pay()).toBeDisabled();
  });
});
