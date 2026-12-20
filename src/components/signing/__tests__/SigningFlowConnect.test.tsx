import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { SigningFlowProvider, useSigningFlow } from "@/components/signing/SigningFlowProvider";
import type { SigningFlow } from "@/lib/signing/types";
import { useAuthStore } from "@/stores/auth-store";

vi.mock("@creit.tech/stellar-wallets-kit", () => ({ StellarWalletsKit: {} }));
vi.mock("@/hooks/use-wallet-kit", () => ({ useWalletKit: () => ({ address: null, networkPassphrase: "Test" }) }));
vi.mock("@/lib/api/orders", () => ({ getOrderById: vi.fn() }));
vi.mock("@/components/wallet/ConnectedWalletReadiness", () => ({ ConnectedWalletReadiness: () => null }));
vi.mock("@/components/wallet/WalletConnectModal", () => ({
  WalletConnectModal: ({ isOpen, onClose, onConnected }: { isOpen: boolean; onClose: () => void; onConnected: (a: string) => void }) =>
    isOpen ? (
      <>
        <button onClick={() => { onConnected("GNEW"); onClose(); }}>connect</button>
        <button onClick={onClose}>dismiss</button>
      </>
    ) : null,
}));

const run = vi.fn();
const flow: SigningFlow = { id: "refund", title: "Refund", doneText: "Refund requested", steps: [{ operation: "refund", linkLabel: "Refund", run }] };
const onCancel = vi.fn();

function Start(): React.JSX.Element {
  const { start } = useSigningFlow();
  return <button onClick={() => void start(flow, { orderId: "ord_1", input: undefined, onCancel })}>start</button>;
}

beforeEach(() => {
  vi.clearAllMocks();
  run.mockResolvedValue({});
  useAuthStore.setState({ token: "t", user: { id: "u", wallet: { type: "EXTERNAL" } } as never });
  render(<SigningFlowProvider><Start /></SigningFlowProvider>);
  fireEvent.click(screen.getByText("start"));
});

it("asks for a wallet first and continues once it is connected", async () => {
  expect(run).not.toHaveBeenCalled();
  await act(async () => fireEvent.click(screen.getByText("connect")));
  expect(run).toHaveBeenCalledOnce();
  expect(screen.getByRole("dialog")).toHaveTextContent("Refund requested");
  expect(onCancel).not.toHaveBeenCalled();
});

it("closing the wallet list closes the flow", () => {
  fireEvent.click(screen.getByText("dismiss"));
  expect(onCancel).toHaveBeenCalledOnce();
  expect(screen.queryByText("connect")).not.toBeInTheDocument();
  expect(run).not.toHaveBeenCalled();
});
