"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ANSWER_COPY } from "@/constants/service-requests-copy";
import { cn } from "@/lib/cn";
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
  const [isOpen, setIsOpen] = useState(false);
  const { service, client, requirements } = request;
  const clientName = getMarketplaceUserDisplayName(client, "Client");
  const status = requestStatus(request);
  const isWaiting = status === "REQUESTED";
  const textRef = useRef<HTMLParagraphElement>(null);
  const [isCut, setIsCut] = useState(false);

  // How many lines the text takes depends on the width, so it is measured
  useEffect(() => {
    if (isOpen) return undefined;
    const measure = (): void => {
      const text = textRef.current;
      if (text) setIsCut(text.scrollHeight > text.clientHeight + 1);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isOpen, requirements]);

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

      <div>
        <p ref={textRef} className={cn("whitespace-pre-wrap break-words text-body text-text-primary", !isOpen && "line-clamp-3")}>
          {requirements}
        </p>
        {isCut && (
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
            className="inline-flex min-h-11 cursor-pointer items-center text-helper font-semibold text-primary hover:underline"
          >
            {isOpen ? "Read less" : "Read more"}
          </button>
        )}
      </div>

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
