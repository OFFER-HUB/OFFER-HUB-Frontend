"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getChatIdByOrderId } from "@/data/chat.data";
import { hasClientRating } from "@/data/rating.data";
import type { ServiceOrder } from "@/types/service.types";
import { formatDate } from "@/lib/date-formatters";
import { formatUsdc } from "@/lib/money";


export interface OrderCardProps {
  order: ServiceOrder;
  onRateClient: (order: ServiceOrder) => void;
}

export function OrderCard({ order, onRateClient }: OrderCardProps): React.JSX.Element {
  const isCompleted = order.status === "completed" || order.status === "delivered";
  const alreadyRated = hasClientRating(order.id);

  return (
    <div className="flex flex-col items-start gap-3 p-4 rounded-xl bg-background sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "w-10 h-10 shrink-0 rounded-full flex items-center justify-center",
            "bg-primary text-white font-semibold text-sm"
          )}
        >
          {order.clientAvatar}
        </div>
        <div>
          <p className="font-medium text-text-primary">{order.clientName}</p>
          <p className="text-sm text-text-secondary">Ordered {formatDate(order.orderedAt)}</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right hidden sm:block">
          <p className="font-semibold text-text-primary">{formatUsdc(order.price, { compact: true })}</p>
          <p className="text-xs text-text-secondary">Due {formatDate(order.deliveryDate)}</p>
        </div>

        <StatusBadge kind="order" status={order.status} />

        <div className="flex items-center gap-1">
          {isCompleted &&
            (alreadyRated ? (
              <span className={cn("p-2 rounded-lg", "text-success")} title="Client rated">
                <Icon path={ICON_PATHS.star} size="sm" />
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onRateClient(order)}
                className={cn(
                  "p-2 rounded-lg",
                  "text-text-secondary hover:text-warning hover:bg-warning/10",
                  "transition-colors cursor-pointer"
                )}
                title="Rate client"
              >
                <Icon path={ICON_PATHS.star} size="sm" />
              </button>
            ))}

          <Link
            href={`/app/chat/${getChatIdByOrderId(order.id)}`}
            className={cn(
              "p-2 rounded-lg",
              "text-text-secondary hover:text-primary hover:bg-primary/10",
              "transition-colors cursor-pointer"
            )}
            title="Chat with client"
          >
            <Icon path={ICON_PATHS.chat} size="sm" />
          </Link>

          {order.hasDispute ? (
            <Link
              href={`/app/freelancer/disputes?order=${order.id}`}
              className={cn(
                "p-2 rounded-lg",
                "text-error hover:bg-error/10",
                "transition-colors cursor-pointer"
              )}
              title="View dispute"
            >
              <Icon path={ICON_PATHS.flag} size="sm" />
            </Link>
          ) : (
            <Link
              href={`/app/freelancer/disputes/new?order=${order.id}`}
              className={cn(
                "p-2 rounded-lg",
                "text-text-secondary hover:text-warning hover:bg-warning/10",
                "transition-colors cursor-pointer"
              )}
              title="Open dispute"
            >
              <Icon path={ICON_PATHS.flag} size="sm" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
