"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { NEUMORPHIC_CARD } from "@/lib/styles";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { toDisplayStatus } from "@/constants/status-map";
import type { Order } from "@/types/order.types";
import { formatDate } from "@/lib/date-formatters";
import { splitUsdc } from "@/lib/money";

const SOURCE_LABEL: Record<Order["source"], string> = {
  SERVICE: "From a service",
  APPLICATION: "From a job",
  DIRECT: "Direct order",
};

interface OrderSummaryHeaderProps {
  order: Order;
  /** The other party's uploads/notes/status changes only show up after a
   * refresh — this lets the buyer/seller pull the latest without reloading
   * the whole page. Optional so this component still works wherever the
   * caller doesn't have a refetch to offer. */
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function OrderSummaryHeader({
  order,
  onRefresh,
  isRefreshing = false,
}: OrderSummaryHeaderProps): React.JSX.Element {
  const [copiedId, setCopiedId] = useState(false);
  const amount = splitUsdc(order.amount);

  const createdDate = formatDate(order.createdAt);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(order.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className={cn(NEUMORPHIC_CARD, "p-6 sm:p-8")}>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-primary/10 text-primary">
              {SOURCE_LABEL[order.source]}
            </span>

            <button
              type="button"
              onClick={handleCopyId}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono text-text-secondary",
                "bg-background shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff]",
                "hover:text-text-primary transition-colors"
              )}
              title="Copy Order ID"
            >
              <Icon path={copiedId ? ICON_PATHS.check : ICON_PATHS.copy} size="sm" className="w-3.5 h-3.5" />
              <span>{copiedId ? "Copied" : `#${order.id.slice(-8)}`}</span>
            </button>

            <span className="text-xs text-text-secondary flex items-center gap-1">
              <Icon path={ICON_PATHS.calendar} size="sm" className="w-3.5 h-3.5" />
              <span>Created {createdDate}</span>
            </span>

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className={cn(
                  "inline-flex items-center justify-center w-6 h-6 rounded-full text-text-secondary",
                  "bg-background shadow-[2px_2px_4px_#d1d5db,-2px_-2px_4px_#ffffff]",
                  "hover:text-text-primary transition-colors disabled:opacity-60"
                )}
                title="Refresh order"
              >
                <Icon
                  path={ICON_PATHS.refresh}
                  size="sm"
                  className={cn("w-3.5 h-3.5", isRefreshing && "animate-spin")}
                />
              </button>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight leading-snug">
            {order.title}
          </h1>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-6 pt-4 md:pt-0 border-t md:border-t-0 border-black/5">
          <div className="text-left md:text-right">
            <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">Order Amount</p>
            <p className="text-2xl sm:text-3xl font-extrabold text-primary font-mono tracking-tight whitespace-nowrap">
              {amount.value} <span className="text-[13px] text-text-secondary">{amount.unit}</span>
            </p>
          </div>

          <div className="flex items-center">
            <StatusBadge kind="order" status={toDisplayStatus(order)} />
          </div>
        </div>
      </div>
    </div>
  );
}
