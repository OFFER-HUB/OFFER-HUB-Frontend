import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LIVE_INTERVAL_MS, POLL_INTERVAL_MS, useOrderLiveUpdates } from "@/hooks/useOrderLiveUpdates";
import { useAuthStore } from "@/stores/auth-store";

class FakeEventSource {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  static all: FakeEventSource[] = [];
  static get last(): FakeEventSource {
    return FakeEventSource.all[FakeEventSource.all.length - 1];
  }
  readyState = 0;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn();
  private readonly listeners: Record<string, (event: { data: string }) => void> = {};

  constructor(readonly url: string) {
    FakeEventSource.all.push(this);
  }
  addEventListener(type: string, listener: (event: { data: string }) => void): void {
    this.listeners[type] = listener;
  }
  open(): void {
    act(() => {
      this.readyState = 1;
      this.onopen?.();
    });
  }
  emit(type: string, data: unknown): void {
    act(() => this.listeners[type]({ data: JSON.stringify(data) }));
  }
  /** A drop leaves the browser reconnecting; a refusal (404, 403) closes it. */
  fail(readyState: 0 | 2 = 0): void {
    act(() => {
      this.readyState = readyState;
      this.onerror?.();
    });
  }
}

const onEvent = vi.fn<() => Promise<void>>();
const wait = (ms: number): void => act(() => void vi.advanceTimersByTime(ms));
const follow = (orderId = "ord_1", isEnabled = true) =>
  renderHook((props: { orderId: string; isEnabled: boolean }) => useOrderLiveUpdates(props.orderId, { onEvent, isEnabled: props.isEnabled }), {
    initialProps: { orderId, isEnabled },
  });

function setPage(visibility: DocumentVisibilityState, isOnline = true): void {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(visibility);
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(isOnline);
}

describe("useOrderLiveUpdates", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("EventSource", FakeEventSource);
    vi.spyOn(Math, "random").mockReturnValue(0);
    FakeEventSource.all = [];
    onEvent.mockReset().mockResolvedValue(undefined);
    setPage("visible");
    useAuthStore.setState({ token: "a b" });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** Opens the stream and lets the read that follows it pass. */
  function followLive() {
    const hook = follow();
    FakeEventSource.last.open();
    wait(500);
    onEvent.mockClear();
    return hook;
  }

  it("opens one stream for the order, with the token", () => {
    const { result } = follow();
    expect(FakeEventSource.all).toHaveLength(1);
    expect(FakeEventSource.last.url).toMatch(/\/orders\/ord_1\/stream\?token=a%20b$/);
    expect(result.current).toBe("connecting");
    FakeEventSource.last.open();
    expect(result.current).toBe("live");
    wait(500);
    expect(onEvent).toHaveBeenCalledTimes(1);
  });

  it("several events in a row read the order once", () => {
    followLive();
    for (let i = 0; i < 3; i += 1) {
      FakeEventSource.last.emit("order", { orderId: "ord_1", type: "order.released" });
      wait(200);
    }
    expect(onEvent).not.toHaveBeenCalled();
    wait(300);
    expect(onEvent).toHaveBeenCalledTimes(1);
  });

  it("ignores another order's event and pings", () => {
    followLive();
    FakeEventSource.last.emit("order", { orderId: "ord_2" });
    FakeEventSource.last.emit("ping", { type: "ping" });
    wait(1_000);
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("reads the order every minute while live, for files and notes", () => {
    followLive();
    wait(LIVE_INTERVAL_MS);
    expect(onEvent).toHaveBeenCalledTimes(1);
  });

  it("retries after 1, 2 and 4 seconds, then polls and tries the stream every 2 minutes", () => {
    const { result } = follow();
    for (const [i, ms] of [1_000, 2_000, 4_000].entries()) {
      FakeEventSource.last.fail();
      wait(ms - 1);
      expect(FakeEventSource.all).toHaveLength(i + 1);
      wait(1);
      expect(FakeEventSource.all).toHaveLength(i + 2);
    }
    FakeEventSource.last.fail();
    expect(result.current).toBe("polling");
    wait(POLL_INTERVAL_MS);
    expect(onEvent).toHaveBeenCalledTimes(1);
    wait(120_000 - POLL_INTERVAL_MS);
    expect(FakeEventSource.all).toHaveLength(5);

    FakeEventSource.last.open();
    expect(result.current).toBe("live");
    wait(500);
    onEvent.mockClear();
    wait(POLL_INTERVAL_MS);
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("polls at once when the API refuses the stream", () => {
    const { result } = follow();
    FakeEventSource.last.fail(2);
    expect(result.current).toBe("polling");
    wait(60_000);
    expect(FakeEventSource.all).toHaveLength(1);
    expect(onEvent).toHaveBeenCalledTimes(2);
  });

  it("gives up on a stream that always drops right after opening", () => {
    const { result } = follow();
    for (const ms of [1_000, 2_000, 4_000]) {
      FakeEventSource.last.open();
      FakeEventSource.last.fail();
      wait(ms);
    }
    FakeEventSource.last.open();
    FakeEventSource.last.fail();
    expect(result.current).toBe("polling");
  });

  it("a failed read doesn't stop the next one", async () => {
    followLive();
    onEvent.mockRejectedValueOnce(new Error("offline"));
    await act(() => vi.advanceTimersByTimeAsync(LIVE_INTERVAL_MS * 2));
    expect(onEvent).toHaveBeenCalledTimes(2);
  });

  it("closes the stream before following another order, and on unmount", () => {
    const { rerender, unmount } = follow();
    const first = FakeEventSource.last;
    rerender({ orderId: "ord_2", isEnabled: true });
    expect(first.close).toHaveBeenCalled();
    expect(FakeEventSource.all).toHaveLength(2);
    FakeEventSource.last.fail(2);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    ["hidden", "visibilitychange", document, () => setPage("hidden")],
    ["offline", "offline", window, () => setPage("visible", false)],
  ] as const)("stops while %s, and catches up after", (_name, event, target, leave) => {
    const { result } = followLive();
    const first = FakeEventSource.last;
    leave();
    act(() => void target.dispatchEvent(new Event(event)));
    expect(first.close).toHaveBeenCalled();
    expect(result.current).toBe("paused");
    wait(300_000);
    expect(onEvent).not.toHaveBeenCalled();

    setPage("visible");
    act(() => void target.dispatchEvent(new Event(event === "offline" ? "online" : event)));
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(FakeEventSource.all).toHaveLength(2);
  });

  it("stops when the order is finished", () => {
    const { result, rerender } = followLive();
    rerender({ orderId: "ord_1", isEnabled: false });
    expect(FakeEventSource.last.close).toHaveBeenCalled();
    expect(result.current).toBe("paused");
    expect(vi.getTimerCount()).toBe(0);
  });
});
