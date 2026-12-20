"use client";

import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WorkspaceHeader } from "@/components/workspace";
import { MODE_LABEL } from "@/constants/glossary";
import { toDisplayStatus } from "@/constants/status-map";
import type { LiveMode } from "@/hooks/useOrderLiveUpdates";
import type { ViewerRole } from "@/lib/orders/next-step";
import type { Order } from "@/types/order.types";
import { OrderHeaderMenu } from "./OrderHeaderMenu";
import { OrderLiveIndicator } from "./OrderLiveIndicator";

const COPIED_MS = 2000;

function CopyOrderId({ id }: { id: string }): React.JSX.Element {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [isCopied]);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(id);
      setIsCopied(true);
    } catch {
      // The browser refused; the id stays on screen to copy by hand
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      title={isCopied ? "Copied" : "Copy order ID"}
      className="cursor-pointer rounded hover:text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="sr-only">Copy order ID </span>
      <span aria-live="polite">{isCopied ? "Copied" : `#${id.slice(-8)}`}</span>
    </button>
  );
}

interface OrderWorkspaceHeaderProps {
  order: Order;
  viewer: ViewerRole | null;
  counterpartName: string;
  liveMode: LiveMode;
  lastUpdatedAt: Date | null;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function OrderWorkspaceHeader({
  order,
  viewer,
  counterpartName,
  liveMode,
  lastUpdatedAt,
  onRefresh,
  isRefreshing,
}: OrderWorkspaceHeaderProps): React.JSX.Element {
  const mode = MODE_LABEL[viewer === "seller" ? "freelancer" : "client"].toLowerCase();
  return (
    <WorkspaceHeader
      backHref="/app/orders"
      backLabel="All orders"
      title={order.title}
      subtitle={
        <>
          {viewer && `You're ${mode} · with ${counterpartName} · `}
          <CopyOrderId id={order.id} />
        </>
      }
      badge={<StatusBadge kind="order" status={toDisplayStatus(order)} />}
      actions={
        lastUpdatedAt && (
          <OrderLiveIndicator
            mode={liveMode}
            lastUpdatedAt={lastUpdatedAt}
            version={`${order.status} ${order.updatedAt}`}
            isRefreshing={isRefreshing}
          />
        )
      }
      menu={<OrderHeaderMenu onRefresh={onRefresh} isRefreshing={isRefreshing} />}
    />
  );
}
