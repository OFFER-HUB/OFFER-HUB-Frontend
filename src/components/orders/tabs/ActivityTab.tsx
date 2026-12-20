"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CopyValue } from "@/components/ui/CopyValue";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { ROLE_LABEL } from "@/constants/glossary";
import { getDisputeById } from "@/lib/api/disputes";
import { addOrderProjectNote } from "@/lib/api/orders";
import { formatDate, formatTime } from "@/lib/date-formatters";
import { buildOrderActivity, type ActivityEvent, type ActivityKind } from "@/lib/orders/activity";
import { canAddToOrder } from "@/lib/orders/files";
import { useAuthStore } from "@/stores/auth-store";
import type { UseOrderDeliveriesResult } from "@/hooks/useOrderDeliveries";
import type { Order } from "@/types/order.types";
import { TabSkeleton } from "./TabSkeleton";

const PAGE_SIZE = 50;

const KIND_ICON: Record<ActivityKind, string> = {
  created: ICON_PATHS.document,
  funded: ICON_PATHS.lock,
  delivery: ICON_PATHS.upload,
  changes_requested: ICON_PATHS.refresh,
  approved: ICON_PATHS.check,
  claimed: ICON_PATHS.clock,
  released: ICON_PATHS.check,
  refunded: ICON_PATHS.arrowLeft,
  dispute_opened: ICON_PATHS.alertTriangle,
  cancelled: ICON_PATHS.x,
  expired: ICON_PATHS.clock,
  note: ICON_PATHS.chat,
};

/** When the dispute was opened. The order itself carries no date for it. */
function useDisputeDate(disputeId: string | undefined): string | null {
  const token = useAuthStore((s) => s.token);
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  useEffect(() => {
    if (!token || !disputeId) return undefined;
    let isActive = true;
    getDisputeById(token, disputeId).then(
      (dispute) => isActive && setOpenedAt(dispute.createdAt),
      (error) => console.error("Failed to load the dispute date:", error)
    );
    return () => {
      isActive = false;
    };
  }, [token, disputeId]);
  return openedAt;
}

function EventRow({ event, isLast }: { event: ActivityEvent; isLast: boolean }): React.JSX.Element {
  const actor = event.actor === "platform" ? "OfferHub" : event.actor && ROLE_LABEL[event.actor];
  return (
    <li className="relative flex gap-4 pb-5 last:pb-0">
      {!isLast && <span aria-hidden="true" className="absolute bottom-0 left-5 top-11 w-px bg-border-light" />}
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-primary shadow-small">
        <Icon path={KIND_ICON[event.kind]} size="sm" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-body font-semibold text-text-primary">{event.title}</p>
        <p className="text-helper text-text-secondary">
          {[formatDate(event.at), formatTime(event.at), actor].filter(Boolean).join(" · ")}
        </p>
        {event.detail && <p className="mt-1 whitespace-pre-wrap break-words text-body text-text-primary">{event.detail}</p>}
        {(event.code || event.link) && (
          <div className="flex flex-wrap items-center gap-x-4">
            {event.code && <CopyValue label={event.code.label} value={event.code.value} />}
            {event.link && (
              <a
                href={event.link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1 text-helper font-semibold text-primary hover:underline"
              >
                {event.link.label}
                <Icon path={ICON_PATHS.externalLink} size="sm" />
              </a>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

function NoteForm({ orderId, onOrderUpdated }: { orderId: string; onOrderUpdated: (order: Order) => void }): React.JSX.Element {
  const token = useAuthStore((s) => s.token);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!token || !message.trim()) return;
    setIsSending(true);
    setHasFailed(false);
    try {
      onOrderUpdated(await addOrderProjectNote(token, orderId, message.trim()));
      setMessage("");
    } catch (error) {
      console.error("Failed to add the note:", error);
      setHasFailed(true);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-2">
      <label htmlFor="order-note" className="text-body font-semibold text-text-primary">Add a note</label>
      <textarea
        id="order-note"
        rows={2}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        aria-describedby="order-note-hint"
        className="w-full resize-y rounded-xl bg-background px-4 py-3 text-body text-text-primary shadow-inset outline-none focus:ring-2 focus:ring-primary"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p id="order-note-hint" role={hasFailed ? "alert" : undefined} className={`text-helper ${hasFailed ? "text-danger" : "text-text-secondary"}`}>
          {hasFailed ? "We couldn't add your note. Try again." : "Both of you see it, and it can't be edited."}
        </p>
        <Button type="submit" variant="secondary" loading={isSending} disabled={!message.trim()}>Add note</Button>
      </div>
    </form>
  );
}

interface ActivityTabProps {
  order: Order;
  data: UseOrderDeliveriesResult;
  onOrderUpdated: (order: Order) => void;
}

export function ActivityTab({ order, data, onOrderUpdated }: ActivityTabProps): React.JSX.Element {
  const { deliveries, isLoading, hasError, refetch } = data;
  const disputeOpenedAt = useDisputeDate(order.dispute?.id);
  const [shown, setShown] = useState(PAGE_SIZE);
  const events = useMemo(() => buildOrderActivity(order, deliveries, disputeOpenedAt), [order, deliveries, disputeOpenedAt]);
  const visible = events.slice(0, shown);

  if (isLoading) return <TabSkeleton label="Loading activity…" />;
  return (
    <Card className="space-y-6">
      {canAddToOrder(order) && <NoteForm orderId={order.id} onOrderUpdated={onOrderUpdated} />}
      {hasError && (
        <ErrorState variant="inline" message="Couldn't load deliveries, so they may be missing here." retryLabel="Retry" onRetry={() => void refetch()} />
      )}
      <ol aria-label="Activity, newest first">
        {visible.map((event, index) => (
          <EventRow key={event.id} event={event} isLast={index === visible.length - 1} />
        ))}
      </ol>
      {events.length > shown && (
        <Button type="button" variant="secondary" onClick={() => setShown(shown + PAGE_SIZE)}>Show older</Button>
      )}
    </Card>
  );
}
