import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SigningFlowProvider, useSigningFlow, type StartOptions } from "@/components/signing/SigningFlowProvider";
import {
  approveAndRelease,
  claimPayment,
  lockPayment,
  markDelivered,
  openDisputeFlow,
  payout,
  refund,
} from "@/lib/signing/flows";
import type { SigningFlow } from "@/lib/signing/types";
import { useAuthStore } from "@/stores/auth-store";

const ADDRESS = "GBUYER0000WALLET";
const mocks = vi.hoisted(() => ({
  address: null as string | null,
  signTransaction: vi.fn(),
  create: vi.fn(),
  fund: vi.fn(),
  release: vi.fn(),
  milestoneRelease: vi.fn(),
  dispute: vi.fn(),
  refund: vi.fn(),
  claim: vi.fn(),
  submit: vi.fn(),
  getOrder: vi.fn(),
  markCompleted: vi.fn(),
  openDispute: vi.fn(),
  preparePayout: vi.fn(),
  submitPayout: vi.fn(),
}));

vi.mock("@creit.tech/stellar-wallets-kit", () => ({
  StellarWalletsKit: { signTransaction: mocks.signTransaction, selectedModule: { productName: "Freighter" } },
}));
vi.mock("@/hooks/use-wallet-kit", () => ({ useWalletKit: () => ({ address: mocks.address, networkPassphrase: "Test" }) }));
vi.mock("@/lib/api/escrow", () => ({
  prepareEscrowCreate: mocks.create,
  prepareEscrowFund: mocks.fund,
  prepareReleaseStep: mocks.release,
  prepareMilestoneReleaseStep: mocks.milestoneRelease,
  prepareDisputeStep: mocks.dispute,
  prepareRefundStep: mocks.refund,
  prepareClaim: mocks.claim,
  submitEscrowXdr: mocks.submit,
}));
vi.mock("@/lib/api/orders", () => ({
  getOrderById: mocks.getOrder,
  markOrderCompleted: mocks.markCompleted,
  openDispute: mocks.openDispute,
}));
vi.mock("@/lib/api/payout", () => ({ preparePayoutTransfer: mocks.preparePayout, submitPayoutTransfer: mocks.submitPayout }));
vi.mock("@/components/wallet/ConnectedWalletReadiness", () => ({ ConnectedWalletReadiness: () => null }));
vi.mock("@/components/wallet/WalletConnectModal", () => ({
  WalletConnectModal: ({ isOpen, onClose, onConnected }: { isOpen: boolean; onClose: () => void; onConnected: (a: string) => void }) =>
    isOpen ? (
      <div data-testid="wallet-connect">
        {/* Like the real one, it closes itself after it connects */}
        <button onClick={() => { onConnected("GBUYER0000WALLET"); onClose(); }}>connect</button>
        <button onClick={onClose}>dismiss</button>
      </div>
    ) : null,
}));

const prepared = (step: string | null = null, signer: string | null = null, expiresAt = Date.now() + 60_000): object => ({
  unsignedXdr: "XDR",
  expiresAt,
  step,
  signer,
});

let api: ReturnType<typeof useSigningFlow>;
function Grab(): null {
  const flow = useSigningFlow();
  useLayoutEffect(() => {
    api = flow;
  });
  return null;
}

type Options<I> = Partial<StartOptions<I>> & { input: I };
async function start<I>(flow: SigningFlow<I>, options: Options<I>): Promise<void> {
  await act(async () => {
    void api.start(flow, { orderId: "ord_1", callerRole: "buyer", ...options });
  });
}
const dialog = (): HTMLElement => screen.getByRole("dialog");
const click = async (name: string): Promise<void> => {
  await act(async () => fireEvent.click(within(dialog()).getByRole("button", { name })));
};
/** The pause between two steps. */
const nextStep = (text: string): Promise<HTMLElement> => screen.findByText(text, {}, { timeout: 2500 });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.address = ADDRESS;
  mocks.signTransaction.mockResolvedValue({ signedTxXdr: "SIGNED" });
  mocks.submit.mockImplementation((_t, _o, _x, operation: string) =>
    Promise.resolve({ transactionHash: `hash-${operation}-${mocks.submit.mock.calls.length}` })
  );
  mocks.create.mockResolvedValue(prepared());
  mocks.fund.mockResolvedValue(prepared());
  mocks.dispute.mockResolvedValue(prepared("dispute", "buyer"));
  mocks.refund.mockResolvedValue(prepared("dispute", "buyer"));
  mocks.getOrder.mockResolvedValue({ id: "ord_1" });
  useAuthStore.setState({ token: "t", user: { id: "usr_1", wallet: { id: "w", publicKey: ADDRESS, type: "EXTERNAL" } } as never });
  render(
    <SigningFlowProvider>
      <Grab />
    </SigningFlowProvider>
  );
});

describe("two steps", () => {
  it("creates and funds with one click, and links both transactions", async () => {
    const onDone = vi.fn();
    await start(lockPayment, { input: undefined, onDone });
    expect(within(dialog()).getByText("Escrow created")).toBeInTheDocument();
    expect(dialog()).toHaveTextContent("Step 1 of 2 · Create the payment contract");
    await nextStep("Payment locked");
    expect(screen.getByRole("link", { name: /Create transaction/ })).toHaveAttribute("href", expect.stringContaining("/tx/hash-create-1"));
    expect(screen.getByRole("link", { name: /Fund transaction/ })).toHaveAttribute("href", expect.stringContaining("/tx/hash-fund-2"));
    expect(onDone).toHaveBeenCalledWith(["hash-create-1", "hash-fund-2"]);
    await click("Done");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("retries only the step that failed", async () => {
    mocks.fund.mockRejectedValueOnce(new Error("Network down"));
    await start(lockPayment, { input: undefined });
    await nextStep("Network down");
    expect(dialog()).toHaveTextContent("Step 2 of 2 · Lock the payment in the contract");
    await click("Retry step 2");
    await nextStep("Payment locked");
    expect(mocks.create).toHaveBeenCalledTimes(1);
    expect(mocks.fund).toHaveBeenCalledTimes(2);
  });

  it("starts at the funding when the contract already exists", async () => {
    await start(lockPayment, { input: undefined, order: { escrow: { trustlessContractId: "CC5T" } } as never });
    await nextStep("Payment locked");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("skips a step whose answer was lost", async () => {
    mocks.submit.mockRejectedValueOnce(new Error("Timeout"));
    await start(lockPayment, { input: undefined });
    mocks.getOrder.mockResolvedValue({ escrow: { trustlessContractId: "CC5T" } });
    await click("Retry step 1");
    await nextStep("Payment locked");
    expect(mocks.create).toHaveBeenCalledTimes(1);
  });

  it("approves and then releases, or only releases when it was approved before", async () => {
    mocks.release.mockResolvedValueOnce(prepared("approve_milestone", "buyer")).mockResolvedValue(prepared("release", "buyer"));
    await start(approveAndRelease, { input: undefined });
    await nextStep("Payment released");
    expect(mocks.signTransaction).toHaveBeenCalledTimes(2);
    await click("Done");
    await start(approveAndRelease, { input: undefined });
    await nextStep("Payment released");
    expect(mocks.signTransaction).toHaveBeenCalledTimes(3);
  });
});

describe("orders paid in milestones", () => {
  const milestone = (milestoneRef: string, status: string, onChainIndex: number) => ({ id: `mil_${milestoneRef}`, milestoneRef, status, onChainIndex, title: milestoneRef, amount: "200.00" });
  const order = {
    id: "ord_1",
    nextActionMilestoneRef: "m2",
    milestones: [milestone("m1", "RELEASED", 0), milestone("m2", "COMPLETED", 1), milestone("m3", "OPEN", 2)],
  } as never;
  const inMilestone = (milestoneRef: string, step: string, signer: string): object => ({ ...prepared(step, signer), milestoneRef });
  const done = { unsignedXdr: null, expiresAt: null, step: null, signer: null };
  /** What the modal said each time the wallet was asked to sign. */
  const seenAtSignature = (): string[] => {
    const seen: string[] = [];
    mocks.signTransaction.mockImplementation(async () => {
      // Lets the modal render what the step reported before reading it
      await new Promise((resolve) => setTimeout(resolve, 0));
      seen.push(document.body.textContent ?? "");
      return { signedTxXdr: "SIGNED" };
    });
    return seen;
  };

  it("releases the current milestone through its own endpoint and names it", async () => {
    const seen = seenAtSignature();
    mocks.milestoneRelease.mockResolvedValueOnce(inMilestone("m2", "approve_milestone", "buyer")).mockResolvedValue(inMilestone("m2", "release", "buyer"));
    await start(approveAndRelease, { input: undefined, order });
    await nextStep("Payment released");
    expect(mocks.release).not.toHaveBeenCalled();
    expect(mocks.milestoneRelease).toHaveBeenCalledWith("t", "ord_1", "m2");
    expect(mocks.submit.mock.calls.map((call) => call[5])).toEqual(["m2", "m2"]);
    expect(seen.every((text) => text.includes("Milestone 2 of 3"))).toBe(true);
  });

  it("the freelancer delivers the current milestone", async () => {
    const delivering = { ...(order as object), nextActionMilestoneRef: "m3", milestones: [milestone("m1", "RELEASED", 0), milestone("m2", "RELEASED", 1), milestone("m3", "OPEN", 2)] } as never;
    mocks.milestoneRelease.mockResolvedValue(inMilestone("m3", "complete_milestone", "seller"));
    await start(markDelivered, { input: undefined, order: delivering, callerRole: "seller" });
    await nextStep("Work marked as delivered");
    expect(mocks.milestoneRelease).toHaveBeenCalledWith("t", "ord_1", "m3");
    expect(mocks.submit).toHaveBeenCalledWith("t", "ord_1", "SIGNED", "release", expect.any(String), "m3");
    expect(mocks.markCompleted).toHaveBeenCalledOnce();
  });

  it("a dispute signs every milestone still holding funds, then records the dispute once", async () => {
    const seen = seenAtSignature();
    mocks.dispute
      .mockResolvedValueOnce(inMilestone("m2", "dispute", "buyer"))
      .mockResolvedValueOnce(inMilestone("m3", "dispute", "buyer"))
      .mockResolvedValue(done);
    await start(openDisputeFlow, { input: { reason: "NOT_DELIVERED", description: "Nothing arrived after two weeks." }, order });
    await nextStep("Dispute opened");
    expect(mocks.submit.mock.calls.map((call) => call[5])).toEqual(["m2", "m3"]);
    expect(seen[0]).toContain("Milestone 2 of 3");
    expect(seen[1]).toContain("Milestone 3 of 3");
    expect(mocks.openDispute).toHaveBeenCalledOnce();
  });

  it("a refund loops the same way", async () => {
    mocks.refund.mockResolvedValueOnce(inMilestone("m2", "dispute", "buyer")).mockResolvedValueOnce(inMilestone("m3", "dispute", "buyer")).mockResolvedValue(done);
    await start(refund, { input: { reason: "Never delivered" }, order });
    await nextStep("Refund requested");
    expect(mocks.signTransaction).toHaveBeenCalledTimes(2);
  });

  it("stops when the API still asks for the milestone it just signed", async () => {
    mocks.refund.mockResolvedValue(inMilestone("m2", "dispute", "buyer"));
    await start(refund, { input: { reason: "Never delivered" }, order });
    await nextStep("The last milestone isn't confirmed yet. Try again in a moment.");
    expect(mocks.signTransaction).toHaveBeenCalledTimes(1);
  });

  it("an order paid in one release keeps signing once, with no milestone", async () => {
    mocks.release.mockResolvedValue(prepared("release", "buyer"));
    await start(approveAndRelease, { input: undefined, order: { id: "ord_1", milestones: [milestone("m1", "COMPLETED", 0)] } as never });
    await nextStep("Payment released");
    expect(mocks.milestoneRelease).not.toHaveBeenCalled();
    expect(mocks.submit.mock.calls.every((call) => call[5] === undefined)).toBe(true);
    expect(dialog()).not.toHaveTextContent("Milestone");
  });
});

describe("what the user wrote", () => {
  const input = { reason: "NOT_DELIVERED" as const, description: "Nothing arrived after two weeks." };

  it("Retry opens the dispute with the same reason and description", async () => {
    mocks.signTransaction.mockRejectedValueOnce(new Error("User rejected the request"));
    await start(openDisputeFlow, { input });
    expect(dialog()).toHaveTextContent("You rejected the request in your wallet");
    expect(dialog()).toHaveTextContent("Your dispute details are saved.");
    await click("Retry");
    expect(mocks.openDispute).toHaveBeenCalledWith("t", { orderId: "ord_1", openedBy: "BUYER", ...input });
  });

  it("records the dispute without a second signature when only the record failed", async () => {
    mocks.openDispute.mockRejectedValueOnce(new Error("Server error"));
    await start(openDisputeFlow, { input });
    mocks.dispute.mockResolvedValue({ unsignedXdr: null, expiresAt: null, step: null, signer: null });
    await click("Retry");
    expect(dialog()).toHaveTextContent("Dispute opened");
    expect(mocks.signTransaction).toHaveBeenCalledTimes(1);
    expect(mocks.openDispute).toHaveBeenCalledTimes(2);
  });

  it("stays for the form after Cancel, and goes away once it is done", async () => {
    const onCancel = vi.fn();
    mocks.refund.mockRejectedValueOnce(new Error("Network down"));
    await start(refund, { input: { reason: "Never delivered" }, onCancel });
    await click("Cancel");
    expect(onCancel).toHaveBeenCalledOnce();
    expect(api.getDraft(refund, "ord_1")).toEqual({ reason: "Never delivered" });
    expect(api.getDraft(refund, "ord_2")).toBeUndefined();
    await start(refund, { input: { reason: "Never delivered" } });
    expect(api.getDraft(refund, "ord_1")).toBeUndefined();
  });
});

describe("one step", () => {
  it("delivering never shows the text of a release", async () => {
    let approve: (v: object) => void = () => {};
    mocks.signTransaction.mockReturnValueOnce(new Promise((resolve) => (approve = resolve)));
    mocks.release.mockResolvedValue(prepared("complete_milestone", "seller"));
    await start(markDelivered, { input: undefined, callerRole: "seller" });
    expect(dialog()).toHaveTextContent("Mark the work as delivered");
    expect(dialog()).toHaveTextContent("Confirm in Varial");
    expect(dialog()).not.toHaveTextContent(/release|Step 1/i);
    await act(async () => approve({ signedTxXdr: "SIGNED" }));
    expect(mocks.markCompleted).toHaveBeenCalledWith("t", "ord_1");
  });

  it("the claim is submitted as a claim", async () => {
    mocks.claim.mockResolvedValue(prepared("dispute", "seller"));
    await start(claimPayment, { input: undefined, callerRole: "seller" });
    expect(dialog()).toHaveTextContent("Payment claimed");
    expect(mocks.submit.mock.calls[0][3]).toBe("timeout_claim");
  });

  it("the payout asks for a new quote on each attempt and submits that one", async () => {
    const onQuote = vi.fn();
    mocks.preparePayout
      .mockResolvedValueOnce({ quoteId: "q1", unsignedXdr: "X", expiresAt: Date.now() - 1 })
      .mockResolvedValueOnce({ quoteId: "q2", unsignedXdr: "X", expiresAt: Date.now() + 60_000 });
    await start(payout, { input: { onQuote }, callerRole: "seller" });
    expect(dialog()).toHaveTextContent("The request expired");
    await click("Retry");
    expect(mocks.submitPayout.mock.calls[0].slice(0, 4)).toEqual(["t", "ord_1", "q2", "SIGNED"]);
    expect(onQuote).toHaveBeenCalledTimes(2);
  });
});

describe("the wallet", () => {
  it("is never asked to sign the other side's step", async () => {
    mocks.release.mockResolvedValue(prepared("complete_milestone", "seller"));
    await start(approveAndRelease, { input: undefined });
    expect(dialog()).toHaveTextContent("The freelancer has to sign their step first.");
    expect(mocks.signTransaction).not.toHaveBeenCalled();
  });

  it("must be the one of the account", async () => {
    useAuthStore.setState({ user: { id: "u", wallet: { publicKey: "GOTHER00WXYZ", type: "EXTERNAL" } } as never });
    await start(refund, { input: { reason: "x" } });
    expect(dialog()).toHaveTextContent("Connect GOTH…WXYZ, the wallet of your account.");
    expect(within(dialog()).getByRole("button", { name: "Use another wallet" })).toBeInTheDocument();
    expect(mocks.signTransaction).not.toHaveBeenCalled();
  });

  it("a signature that arrives after Cancel is not sent", async () => {
    let approve: (v: object) => void = () => {};
    mocks.signTransaction.mockReturnValueOnce(new Promise((resolve) => (approve = resolve)));
    await start(refund, { input: { reason: "x" } });
    await click("Cancel");
    await act(async () => approve({ signedTxXdr: "SIGNED" }));
    expect(mocks.submit).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("can be changed while it waits, and the step starts again", async () => {
    mocks.signTransaction.mockReturnValueOnce(new Promise(() => {}));
    await start(refund, { input: { reason: "x" } });
    await click("Use another wallet");
    expect(screen.getAllByTestId("wallet-connect")).toHaveLength(1);
    await act(async () => fireEvent.click(screen.getByText("connect")));
    await waitFor(() => expect(dialog()).toHaveTextContent("Refund requested"));
  });

  it("the modal can't be closed while the transaction is being sent", async () => {
    mocks.submit.mockReturnValueOnce(new Promise(() => {}));
    await start(refund, { input: { reason: "x" } });
    expect(dialog()).toHaveTextContent("Sending to Stellar…");
    expect(within(dialog()).queryAllByRole("button")).toHaveLength(0);
    act(() => api.cancel());
    fireEvent.keyDown(window, { key: "Escape" });
    expect(dialog()).toBeInTheDocument();
  });
});

describe("starting", () => {
  it("a second flow is ignored while one is open", async () => {
    mocks.signTransaction.mockReturnValueOnce(new Promise(() => {}));
    await start(refund, { input: { reason: "x" } });
    await start(lockPayment, { input: undefined });
    expect(mocks.create).not.toHaveBeenCalled();
    expect(api.state.flowId).toBe("refund");
  });

  it("doesn't open for an unclaimed custodial wallet", async () => {
    useAuthStore.setState({ user: { id: "u", wallet: { publicKey: "G", type: "INVISIBLE" } } as never });
    await expect(api.start(lockPayment, { orderId: "ord_1", input: undefined })).rejects.toThrow(/Claim it/);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
