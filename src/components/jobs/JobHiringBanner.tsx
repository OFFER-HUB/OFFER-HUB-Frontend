"use client";

import { useState } from "react";
import { PaymentCountdown } from "@/components/orders/PaymentCountdown";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ActionBanner } from "@/components/workspace";
import { HIRING_COPY } from "@/constants/proposals-copy";
import { useHireOrder } from "@/hooks/useHireOrder";
import { formatDateTime } from "@/lib/date-formatters";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import type { Application } from "@/types/application.types";
import type { OfferStatus } from "@/types/client-offer.types";

const DISMISSED_KEY = "job-reopened-dismissed";

/** The order whose notice was closed last. One is enough: only the latest order has a notice. */
function readDismissed(offerId: string): string | null {
  try {
    return localStorage.getItem(`${DISMISSED_KEY}:${offerId}`);
  } catch {
    return null;
  }
}

function writeDismissed(offerId: string, orderId: string): void {
  try {
    localStorage.setItem(`${DISMISSED_KEY}:${offerId}`, orderId);
  } catch {
    // Storage can be blocked; the notice then comes back on the next visit
  }
}

interface JobHiringBannerProps {
  offer: { id: string; status: OfferStatus };
  applications: Application[];
  token: string | null;
}

/** On the client's job page: the payment a chosen proposal waits for, or why the job is open again. */
export function JobHiringBanner({ offer, applications, token }: JobHiringBannerProps): React.JSX.Element | null {
  const hire = useHireOrder(offer.status, applications, token);
  const [dismissed, setDismissed] = useState(() => readDismissed(offer.id));
  if (!hire) return null;

  const { application, order } = hire;
  const name = getMarketplaceUserDisplayName(application.freelancer);

  if (offer.status === "HIRING") {
    const dueAt = order?.paymentDueAt ?? null;
    return (
      <ActionBanner
        variant="your-turn"
        title={HIRING_COPY.title(name, dueAt && formatDateTime(dueAt))}
        countdown={dueAt && <PaymentCountdown dueAt={dueAt} />}
        primary={
          application.orderId && (
            <ButtonLink href={`/app/orders/${application.orderId}`}>{HIRING_COPY.goToOrder}</ButtonLink>
          )
        }
      />
    );
  }

  if (!order || order.id === dismissed) return null;
  if (order.status !== "EXPIRED" && order.status !== "CANCELLED") return null;

  const title =
    order.status === "EXPIRED"
      ? HIRING_COPY.reopenedByExpiry
      : application.status === "WITHDRAWN"
        ? HIRING_COPY.reopenedByFreelancer(name)
        : HIRING_COPY.reopenedByClient(name);

  return (
    <ActionBanner
      variant="info"
      title={title}
      body={HIRING_COPY.reopenedBody}
      secondary={
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            writeDismissed(offer.id, order.id);
            setDismissed(order.id);
          }}
        >
          {HIRING_COPY.dismiss}
        </Button>
      }
    />
  );
}
