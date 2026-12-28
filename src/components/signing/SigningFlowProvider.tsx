"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit";
import { WalletConnectModal } from "@/components/wallet/WalletConnectModal";
import { useWalletKit } from "@/hooks/use-wallet-kit";
import { getOrderById } from "@/lib/api/orders";
import { SigningError, toSigningError } from "@/lib/signing/errors";
import type { SignedTx, SigningFlow, SigningProgress, SigningRole, SigningStatus } from "@/lib/signing/types";
import { externalWalletRequiredMessage } from "@/lib/signing/wallet";
import { isWalletCancellation, toWalletErrorMessage } from "@/lib/wallet-error-messages";
import { useAuthStore } from "@/stores/auth-store";
import type { Order } from "@/types/order.types";
import { SigningFlowModal } from "./SigningFlowModal";

/** How long "Escrow created" shows before the next step starts. */
const NEXT_STEP_DELAY_MS = 1000;

export interface StartOptions<I> {
  /** Left out by the flows of the wallet itself. */
  orderId?: string;
  callerRole?: SigningRole;
  input: I;
  /** Lets the flow skip the steps that this order already went through. */
  order?: Order;
  onDone?: (txHashes: string[]) => void;
  /** The user closed the flow before the end. Earlier steps may have happened. */
  onCancel?: () => void;
}

export interface SigningState {
  flowId: SigningFlow["id"] | null;
  stepIndex: number;
  status: SigningStatus;
  error: SigningError | null;
  txs: SignedTx[];
  /** The milestone being signed, on an order paid in milestones. */
  progress: SigningProgress | null;
}

interface Session {
  flow: SigningFlow<unknown>;
  options: StartOptions<unknown>;
  state: SigningState;
}

interface SigningFlowContextValue {
  /**
   * Opens the modal and runs the steps. Does nothing while another flow is open.
   * Rejects without opening when the account has no wallet of its own.
   */
  start: <I>(flow: SigningFlow<I>, options: StartOptions<I>) => Promise<void>;
  state: SigningState;
  retry: () => void;
  cancel: () => void;
  /** What the user wrote for a flow of this order that didn't finish. */
  getDraft: <I>(flow: SigningFlow<I>, orderId: string) => I | undefined;
}

const IDLE: SigningState = { flowId: null, stepIndex: 0, status: "idle", error: null, txs: [], progress: null };

const SigningFlowContext = createContext<SigningFlowContextValue | null>(null);

export function useSigningFlow(): SigningFlowContextValue {
  const context = useContext(SigningFlowContext);
  if (!context) throw new Error("useSigningFlow must be used within a SigningFlowProvider");
  return context;
}

const draftKey = (flowId: string, orderId: string): string => `${flowId}:${orderId}`;
const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The one place that signs transactions. Every on-chain action starts a flow here, and one modal shows it. */
export function SigningFlowProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { address, networkPassphrase } = useWalletKit();
  const [session, setSession] = useState<Session | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Read by the running flow, which outlives the render that started it
  const sessionRef = useRef<Session | null>(null);
  const addressRef = useRef(address);
  const isConnectingRef = useRef(false);
  const runId = useRef(0);
  const drafts = useRef(new Map<string, unknown>());

  useEffect(() => {
    addressRef.current = address;
  }, [address]);
  // Stops a flow that is still running when the user signs out
  useEffect(() => () => void (runId.current += 1), []);

  const save = useCallback((next: Session | null): void => {
    sessionRef.current = next;
    setSession(next);
  }, []);
  const update = useCallback(
    (patch: Partial<SigningState>): void => {
      const current = sessionRef.current;
      if (current) save({ ...current, state: { ...current.state, ...patch } });
    },
    [save]
  );
  const toggleConnect = useCallback((isOpen: boolean): void => {
    isConnectingRef.current = isOpen;
    setIsConnecting(isOpen);
  }, []);

  const runFrom = useCallback(
    async (firstIndex: number, isRetry: boolean): Promise<void> => {
      const current = sessionRef.current;
      const token = useAuthStore.getState().token;
      if (!current || !token) return;
      const { flow, options } = current;
      const { orderId = "", callerRole = "buyer" } = options;
      const id = ++runId.current;
      const isStopped = (): boolean => runId.current !== id;

      const sign = async (unsignedXdr: string): Promise<string> => {
        const signer = addressRef.current;
        if (!signer) throw new SigningError("NO_WALLET_CONNECTED", "No wallet connected.");
        const linked = useAuthStore.getState().user?.wallet?.publicKey;
        if (linked && linked !== signer) {
          throw new SigningError(
            "WRONG_SIGNER",
            `Connect ${linked.slice(0, 4)}…${linked.slice(-4)}, the wallet of your account.`
          );
        }
        update({ status: "awaiting_signature" });
        let signed: string;
        try {
          const result = await StellarWalletsKit.signTransaction(unsignedXdr, { networkPassphrase, address: signer });
          signed = result.signedTxXdr;
        } catch (cause) {
          throw isWalletCancellation(cause)
            ? new SigningError("USER_REJECTED", "You rejected the request in your wallet.")
            : new SigningError("API_ERROR", toWalletErrorMessage(cause, "Could not sign the transaction. Please try again."));
        }
        // Closed while the wallet was asking: the signature must not be sent
        if (isStopped()) throw new SigningError("USER_REJECTED", "The flow was closed.");
        update({ status: "submitting" });
        return signed;
      };

      for (let index = firstIndex; index < flow.steps.length; index += 1) {
        const step = flow.steps[index];
        update({ stepIndex: index, status: "building", error: null, progress: null });
        try {
          if (step.isDone && index === firstIndex) {
            // The answer of a failed attempt may have been lost after the step went through, so ask again
            const order = isRetry ? await getOrderById(token, orderId).catch(() => undefined) : options.order;
            if (isStopped()) return;
            if (order && step.isDone(order)) {
              firstIndex += 1;
              continue;
            }
          }
          const onProgress = (progress: SigningProgress | null): void => {
            if (!isStopped()) update({ progress });
          };
          const ctx = { token, orderId, callerRole, order: options.order, onProgress, sign };
          const { txHash } = await step.run(ctx, options.input);
          if (isStopped()) return;
          if (txHash) {
            update({ txs: [...(sessionRef.current?.state.txs ?? []), { label: step.linkLabel, hash: txHash }] });
          }
        } catch (cause) {
          if (!isStopped()) update({ status: "error", error: toSigningError(cause) });
          return;
        }
        if (index < flow.steps.length - 1) {
          update({ status: "confirmed" });
          await wait(NEXT_STEP_DELAY_MS);
          if (isStopped()) return;
        }
      }

      drafts.current.delete(draftKey(flow.id, orderId));
      update({ status: "done" });
      options.onDone?.((sessionRef.current?.state.txs ?? []).map((tx) => tx.hash));
    },
    [networkPassphrase, update]
  );

  const start = useCallback(
    async <I,>(flow: SigningFlow<I>, options: StartOptions<I>): Promise<void> => {
      if (sessionRef.current) return;
      if (useAuthStore.getState().user?.wallet?.type !== "EXTERNAL") {
        throw new SigningError("OWN_WALLET_REQUIRED", externalWalletRequiredMessage());
      }
      if (flow.savedText && options.orderId) drafts.current.set(draftKey(flow.id, options.orderId), options.input);
      save({
        flow: flow as SigningFlow<unknown>,
        options: options as StartOptions<unknown>,
        state: { ...IDLE, flowId: flow.id, status: "building" },
      });
      if (!addressRef.current) return toggleConnect(true);
      await runFrom(0, false);
    },
    [runFrom, save, toggleConnect]
  );

  const retry = useCallback((): void => {
    const current = sessionRef.current;
    if (current?.state.status !== "error") return;
    if (!addressRef.current) return toggleConnect(true);
    void runFrom(current.state.stepIndex, true);
  }, [runFrom, toggleConnect]);

  const close = useCallback((): void => {
    const current = sessionRef.current;
    // Sent already: closing now would hide whether the money moved
    if (!current || current.state.status === "submitting") return;
    runId.current += 1;
    save(null);
    if (current.state.status !== "done") current.options.onCancel?.();
  }, [save]);

  const changeWallet = useCallback((): void => {
    runId.current += 1;
    toggleConnect(true);
  }, [toggleConnect]);

  const handleConnected = useCallback(
    (connected: string): void => {
      addressRef.current = connected;
      toggleConnect(false);
      void runFrom(sessionRef.current?.state.stepIndex ?? 0, true);
    },
    [runFrom, toggleConnect]
  );
  // The wallet modal also calls this right after it connects
  const handleConnectClosed = useCallback((): void => {
    if (!isConnectingRef.current) return;
    toggleConnect(false);
    close();
  }, [close, toggleConnect]);

  const getDraft = useCallback(
    <I,>(flow: SigningFlow<I>, orderId: string): I | undefined =>
      drafts.current.get(draftKey(flow.id, orderId)) as I | undefined,
    []
  );

  const state = session?.state ?? IDLE;
  const value = useMemo(
    () => ({ start, state, retry, cancel: close, getDraft }),
    [start, state, retry, close, getDraft]
  );

  return (
    <SigningFlowContext.Provider value={value}>
      {children}
      {session && !isConnecting && (
        <SigningFlowModal
          flow={session.flow}
          state={session.state}
          onRetry={retry}
          onChangeWallet={changeWallet}
          onClose={close}
        />
      )}
      {/* Without an address it lists the wallets, also when one is connected and the user wants another */}
      <WalletConnectModal
        isOpen={isConnecting}
        onClose={handleConnectClosed}
        onConnected={handleConnected}
        liveAddress={null}
      />
    </SigningFlowContext.Provider>
  );
}
