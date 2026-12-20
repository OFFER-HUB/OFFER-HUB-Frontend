"use client";

import { useEffect, useRef, useState } from "react";
import { buildOrderStreamUrl } from "@/lib/api/orders";
import { useAuthStore } from "@/stores/auth-store";

/** `paused`: the tab is hidden, the browser is offline, or there is nothing to follow. */
export type LiveMode = "connecting" | "live" | "polling" | "paused";

export const POLL_INTERVAL_MS = 30_000;
/** Files and notes of the other person send no event, so the order is also read now and then while live. */
export const LIVE_INTERVAL_MS = 60_000;
const DEBOUNCE_MS = 500;
const MAX_RETRIES = 3;
const MIN_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;
const STREAM_RETRY_MS = 120_000;

interface UseOrderLiveUpdatesOptions {
  /** Reads the order again. It may reject: the next event or tick tries again. */
  onEvent: () => Promise<void>;
  /** False while there is no order to follow, or once it is finished. */
  isEnabled: boolean;
}

/** Up to 25% more, so many tabs don't come back at the same moment. */
function backoff(retries: number): number {
  return Math.min(MIN_BACKOFF_MS * 2 ** retries * (1 + Math.random() / 4), MAX_BACKOFF_MS);
}

function isAboutOrder(event: MessageEvent<string>, orderId: string): boolean {
  try {
    return (JSON.parse(event.data) as { orderId?: string }).orderId === orderId;
  } catch {
    return false;
  }
}

/**
 * Calls `onEvent` when the order may have changed: from the order's event
 * stream, or every 30 seconds while the stream can't be opened.
 */
export function useOrderLiveUpdates(orderId: string, { onEvent, isEnabled }: UseOrderLiveUpdatesOptions): LiveMode {
  const token = useAuthStore((state) => state.token);
  const [mode, setMode] = useState<LiveMode>("connecting");
  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const isFollowing = isEnabled && Boolean(token) && orderId !== "";

  useEffect(() => {
    if (!isFollowing || !token) return undefined;

    const url = buildOrderStreamUrl(token, orderId);
    let source: EventSource | null = null;
    let retries = 0;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    let readTimer: ReturnType<typeof setInterval> | undefined;

    const read = (): void => void onEventRef.current().catch(() => {});
    const readSoon = (): void => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(read, DEBOUNCE_MS);
    };
    const readEvery = (ms: number): void => {
      clearInterval(readTimer);
      readTimer = setInterval(read, ms);
    };
    const closeStream = (): void => {
      source?.close();
      source = null;
      clearTimeout(retryTimer);
    };
    const stop = (): void => {
      closeStream();
      clearTimeout(debounceTimer);
      clearInterval(readTimer);
    };

    function connect(): void {
      closeStream();
      const stream = new EventSource(url);
      source = stream;
      let isOpen = false;

      stream.onopen = () => {
        isOpen = true;
        setMode("live");
        readEvery(LIVE_INTERVAL_MS);
        // Whatever changed before the stream opened
        readSoon();
      };
      stream.addEventListener("order", (event: MessageEvent<string>) => {
        retries = 0;
        if (isAboutOrder(event, orderId)) readSoon();
      });
      // Not reset on open: a stream that opens and drops at once would be retried forever
      stream.addEventListener("ping", () => {
        retries = 0;
      });
      stream.onerror = () => {
        // The API answered with an error instead of a stream, so asking again soon won't help
        const isRefused = !isOpen && stream.readyState === EventSource.CLOSED;
        closeStream();
        if (isRefused || retries >= MAX_RETRIES) {
          retries = MAX_RETRIES;
          setMode("polling");
          readEvery(POLL_INTERVAL_MS);
          retryTimer = setTimeout(connect, STREAM_RETRY_MS);
          return;
        }
        setMode("connecting");
        retryTimer = setTimeout(connect, backoff(retries));
        retries += 1;
      };
    }

    function follow(): void {
      stop();
      if (document.visibilityState !== "visible" || !navigator.onLine) {
        setMode("paused");
        return;
      }
      retries = 0;
      setMode("connecting");
      connect();
    }

    function resume(): void {
      follow();
      if (source) read();
    }

    follow();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("online", resume);
    window.addEventListener("offline", resume);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("online", resume);
      window.removeEventListener("offline", resume);
    };
  }, [isFollowing, token, orderId]);

  return isFollowing ? mode : "paused";
}
