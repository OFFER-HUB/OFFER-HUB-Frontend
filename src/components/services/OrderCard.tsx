"use client";

import { ButtonLink } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { toDisplayStatus } from "@/constants/status-map";
import { formatDate } from "@/lib/date-formatters";
import { getInitials } from "@/lib/marketplace-display";
import { formatUsdc } from "@/lib/money";
import type { ServiceOrder } from "@/types/service.types";

export interface OrderCardProps {
  order: ServiceOrder;
}

/** An order of one of the freelancer's services. Reviews and disputes live on the order page. */
export function OrderCard({ order }: OrderCardProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-background p-4 shadow-inset sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
          {getInitials(order.clientName)}
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium text-text-primary">{order.clientName}</p>
          <p className="text-helper text-text-secondary">
            Ordered {formatDate(order.orderedAt)} ·{" "}
            <span className="whitespace-nowrap">{formatUsdc(order.price)}</span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:shrink-0 sm:flex-nowrap">
        <StatusBadge kind="order" status={toDisplayStatus(order)} />
        <ButtonLink
          href={`/app/chat?userId=${encodeURIComponent(order.clientId)}`}
          variant="secondary"
          size="sm"
          className="min-h-11"
          iconLeft={<Icon path={ICON_PATHS.chat} size="sm" />}
        >
          Message
        </ButtonLink>
        <ButtonLink href={`/app/orders/${order.id}`} variant="tertiary" size="sm" className="min-h-11 whitespace-nowrap px-0">
          View order →
        </ButtonLink>
      </div>
    </div>
  );
}
