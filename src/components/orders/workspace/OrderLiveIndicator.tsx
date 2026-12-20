"use client";

import { useEffect, useState } from "react";
import type { LiveMode } from "@/hooks/useOrderLiveUpdates";
import { cn } from "@/lib/cn";

const MINUTE_MS = 60_000;
const TICK_MS = 30_000;

const DOT_CLASS: Record<LiveMode, string> = {
  live: "bg-success",
  polling: "bg-warning",
  connecting: "bg-text-secondary",
  paused: "bg-text-secondary",
};

function updatedLabel(updatedAt: Date, now: number): string {
  const minutes = Math.floor((now - updatedAt.getTime()) / MINUTE_MS);
  if (minutes < 1) return "Updated just now";
  if (minutes < 60) return `Updated ${minutes} min ago`;
  return `Updated at ${updatedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

interface OrderLiveIndicatorProps {
  mode: LiveMode;
  /** When the order was last read. */
  lastUpdatedAt: Date;
  /** Changes when the order itself changed, not on every read. */
  version: string;
  isRefreshing: boolean;
}

/** How fresh the order on screen is, and whether it updates by itself. */
export function OrderLiveIndicator({
  mode,
  lastUpdatedAt,
  version,
  isRefreshing,
}: OrderLiveIndicatorProps): React.JSX.Element {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  const [firstVersion] = useState(version);

  let label = updatedLabel(lastUpdatedAt, now);
  if (mode === "polling") label += " · checking every 30s";
  if (mode === "connecting") label = "Connecting…";
  if (isRefreshing) label = "Updating…";

  return (
    <div className="flex items-center gap-2 text-helper text-text-secondary">
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", DOT_CLASS[mode])} />
      {/* The text changes every minute; only real changes are announced */}
      <span aria-hidden="true">{label}</span>
      <p role="status" className="sr-only">
        {mode === "polling" && <span>Checking for changes every 30 seconds</span>}
        {/* A new key is a new element, so a second change is announced too */}
        {version !== firstVersion && <span key={version}>Order updated</span>}
      </p>
    </div>
  );
}
