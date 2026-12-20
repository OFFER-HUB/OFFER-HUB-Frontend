"use client";

import { useState } from "react";
import { ButtonLink, Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { WorkspaceHeader } from "@/components/workspace";
import { REQUEST_COPY, STATUS_PAGE_COPY as COPY } from "@/constants/service-requests-copy";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatTimeLeft, useCountdown } from "@/hooks/useCountdown";
import { useServiceRequestActions } from "@/hooks/useServiceRequestActions";
import { formatDate, formatDateTime } from "@/lib/date-formatters";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { formatUsdc } from "@/lib/money";
import type { ServiceRequestDetails } from "@/types/service-request.types";
import type { ServiceRequestStatus } from "@/types/service.types";

interface ServiceRequestDetailProps {
  request: ServiceRequestDetails;
  onChanged: () => void;
}

/** The client's view of a request: where it is and what to do next. */
export function ServiceRequestDetail({ request, onChanged }: ServiceRequestDetailProps): React.JSX.Element {
  const [isConfirming, setIsConfirming] = useState(false);
  const { cancel, isPending, error } = useServiceRequestActions(onChanged);
  // The countdown also moves the page to "didn't answer in time" while it is open
  const { msLeft, isPast } = useCountdown(request.expiresAt);
  const status: ServiceRequestStatus = request.status === "REQUESTED" && isPast ? "EXPIRED" : request.status;
  const { service } = request;
  const name = getMarketplaceUserDisplayName(service.user, "The freelancer");

  const copy: Record<ServiceRequestStatus, { title: string; body: string[] }> = {
    REQUESTED: { title: COPY.waiting(name), body: [COPY.waitingBody(formatTimeLeft(msLeft ?? 0))] },
    ACCEPTED: {
      title: COPY.accepted(name),
      body: [
        COPY.acceptedBody,
        request.acceptedDeliveryDate ? COPY.acceptedDate(formatDate(request.acceptedDeliveryDate)) : "",
      ],
    },
    DECLINED: { title: COPY.declined(name), body: [request.declineReason ?? "", COPY.notCharged] },
    EXPIRED: { title: COPY.expired(name), body: [COPY.notCharged] },
    CANCELLED: { title: COPY.cancelled, body: [COPY.notCharged] },
  };
  const { title, body } = copy[status];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-6">
      <WorkspaceHeader
        backHref="/app/orders"
        backLabel={COPY.back}
        title={service.title}
        subtitle={REQUEST_COPY.terms(`Request to ${name}`, formatUsdc(request.priceAtRequest), service.deliveryDays)}
        badge={<StatusBadge kind="request" status={status} />}
      />

      <Card as="section" aria-labelledby="request-status" className="space-y-4">
        <div>
          <h2 id="request-status" className="text-title font-bold text-text-primary">{title}</h2>
          {body.filter(Boolean).map((line) => (
            <p
              key={line}
              title={status === "REQUESTED" ? formatDateTime(request.expiresAt) : undefined}
              className="mt-1 whitespace-pre-wrap break-words text-body text-text-primary"
            >
              {line}
            </p>
          ))}
        </div>
        {error && <p role="alert" className="text-body font-medium text-danger">{error}</p>}
        <div className="grid gap-3 sm:flex">
          {status === "REQUESTED" && (
            <Button type="button" variant="secondary" onClick={() => setIsConfirming(true)}>{COPY.cancel}</Button>
          )}
          {status === "ACCEPTED" && request.orderId && (
            <ButtonLink href={`/app/orders/${request.orderId}`}>{COPY.goToOrder}</ButtonLink>
          )}
          {(status === "DECLINED" || status === "EXPIRED" || status === "CANCELLED") && (
            <ButtonLink href="/marketplace/services">{COPY.findSimilar}</ButtonLink>
          )}
          {(status === "EXPIRED" || status === "CANCELLED") && service.status === "ACTIVE" && (
            <ButtonLink href={`/marketplace/services/${service.id}?request=1`} variant="secondary">{COPY.requestAgain}</ButtonLink>
          )}
        </div>
      </Card>

      <Card as="section" aria-labelledby="request-text">
        <h2 id="request-text" className="text-title font-bold text-text-primary">{COPY.yourRequest}</h2>
        <p className="mt-2 whitespace-pre-wrap break-words text-body text-text-primary">{request.requirements}</p>
        {request.proposedDeadline && (
          <p className="mt-3 text-helper text-text-secondary">{COPY.wantedBy(formatDate(request.proposedDeadline))}</p>
        )}
      </Card>

      <ConfirmationModal
        isOpen={isConfirming}
        onClose={() => setIsConfirming(false)}
        onConfirm={async () => {
          await cancel(request.id);
          setIsConfirming(false);
        }}
        isLoading={isPending}
        title={COPY.cancelTitle}
        message={COPY.cancelBody(name)}
        confirmText={COPY.cancel}
        cancelText={COPY.keep}
      />
    </div>
  );
}
