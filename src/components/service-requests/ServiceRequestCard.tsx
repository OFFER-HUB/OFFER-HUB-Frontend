"use client";

import { Avatar } from "@/components/ui/Avatar";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ClampedText } from "@/components/ui/ClampedText";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ANSWER_COPY } from "@/constants/service-requests-copy";
import { formatDate } from "@/lib/date-formatters";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { formatUsdc } from "@/lib/money";
import { requestStatus } from "@/lib/service-request-status";
import type { ServiceRequestDetails } from "@/types/service-request.types";
import { RequestCountdown } from "./RequestCountdown";

interface ServiceRequestCardProps {
  request: ServiceRequestDetails;
  onAccept: () => void;
  onDecline: () => void;
}

/** One request, as the freelancer sees it. */
export function ServiceRequestCard({ request, onAccept, onDecline }: ServiceRequestCardProps): React.JSX.Element {
  const { service, client, requirements } = request;
  const clientName = getMarketplaceUserDisplayName(client, "Client");
  const status = requestStatus(request);
  const isWaiting = status === "REQUESTED";

  return (
    <Card as="article" aria-label={`${clientName}: ${service.title}`} className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={clientName} url={client.avatarUrl} />
          <div className="min-w-0">
            <p className="truncate text-body font-semibold text-text-primary">{clientName}</p>
            <p className="text-helper text-text-secondary">{`${service.title} · ${formatUsdc(request.priceAtRequest)}`}</p>
          </div>
        </div>
        {isWaiting ? <RequestCountdown expiresAt={request.expiresAt} /> : <StatusBadge kind="request" status={status} />}
      </div>

      <ClampedText lines={3}>{requirements}</ClampedText>

      {request.proposedDeadline && (
        <p className="text-helper text-text-secondary">{ANSWER_COPY.wantedBy(formatDate(request.proposedDeadline))}</p>
      )}
      {isWaiting && service.status !== "ACTIVE" && (
        <p className="text-helper font-semibold text-tone-warning-fg">{ANSWER_COPY.paused}</p>
      )}

      {isWaiting && (
        <div className="grid gap-3 sm:flex">
          <Button type="button" onClick={onAccept}>{ANSWER_COPY.accept}</Button>
          <Button type="button" variant="secondary" onClick={onDecline}>{ANSWER_COPY.decline}</Button>
        </div>
      )}
      {request.orderId && (
        <ButtonLink href={`/app/orders/${request.orderId}`} variant="secondary">{ANSWER_COPY.goToOrder}</ButtonLink>
      )}
    </Card>
  );
}
