"use client";

import { useRef, useState } from "react";
import { DatePicker } from "@/components/ui/DatePicker";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { MAX_REQUIREMENTS, MIN_REQUIREMENTS, REQUEST_COPY, REQUEST_ERROR } from "@/constants/service-requests-copy";
import { createServiceRequest } from "@/lib/api/service-requests";
import type { MarketplaceService } from "@/lib/api/marketplace";
import { dayFromNow, dayToIso, parseDay } from "@/lib/calendar-day";
import { formatDate } from "@/lib/date-formatters";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { formatUsdc } from "@/lib/money";
import { requestRoute } from "@/lib/routes";
import { useAuthStore } from "@/stores/auth-store";
import type { ServiceRequestApiError } from "@/types/service-request.types";
import { DialogActions, RequestDialog, TextArea } from "./RequestDialog";

interface RequestServiceModalProps {
  service: MarketplaceService;
  onClose: () => void;
}

function toMessage({ code, status }: ServiceRequestApiError): string {
  if (code === "REQUEST_ALREADY_OPEN") return REQUEST_ERROR.alreadyOpen;
  if (code === "SERVICE_NOT_AVAILABLE" || status === 404) return REQUEST_ERROR.unavailable;
  if (status === 403) return REQUEST_ERROR.ownService;
  return REQUEST_ERROR.generic;
}

/** The client says what they need. Nothing is charged: the freelancer has 48 hours to accept. */
export function RequestServiceModal({ service, onClose }: RequestServiceModalProps): React.JSX.Element {
  const token = useAuthStore((state) => state.token);
  const [requirements, setRequirements] = useState("");
  const [preferredDay, setPreferredDay] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** The request to open: the one just sent, or the one already waiting. */
  const [requestId, setRequestId] = useState<string | null>(null);
  const [isSent, setIsSent] = useState(false);
  // The same text and date keep their key, so a retry can't send the request twice
  const attempt = useRef<{ answer: string; key: string } | null>(null);

  const name = getMarketplaceUserDisplayName(service.user, "The freelancer");
  const earliest = dayFromNow(service.deliveryDays);

  async function send(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const text = requirements.trim();
    if (text.length < MIN_REQUIREMENTS) {
      setFieldError(REQUEST_ERROR.tooShort);
      return;
    }
    if (!token || isSending) return;

    const answer = JSON.stringify([text, preferredDay]);
    if (attempt.current?.answer !== answer) attempt.current = { answer, key: crypto.randomUUID() };
    setIsSending(true);
    setError(null);
    try {
      const request = await createServiceRequest(
        token,
        service.id,
        { requirements: text, ...(preferredDay && { proposedDeadline: dayToIso(preferredDay) }) },
        attempt.current.key
      );
      setRequestId(request.id);
      setIsSent(true);
    } catch (cause) {
      console.error("Failed to request the service:", cause);
      const apiError = cause as ServiceRequestApiError;
      setError(toMessage(apiError));
      setRequestId(apiError.details?.requestId ?? null);
    } finally {
      setIsSending(false);
    }
  }

  if (isSent && requestId) {
    return (
      <RequestDialog key="sent" title={REQUEST_COPY.sentTitle} onClose={onClose}>
        <div className="flex items-center gap-4" role="status">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-tone-success-bg text-tone-success-fg">
            <Icon path={ICON_PATHS.check} size="md" />
          </span>
          <p className="text-body text-text-primary">{REQUEST_COPY.sentBody(name)}</p>
        </div>
        <DialogActions>
          <Button type="button" variant="secondary" onClick={onClose}>{REQUEST_COPY.keepBrowsing}</Button>
          <ButtonLink href={requestRoute(requestId)}>{REQUEST_COPY.view}</ButtonLink>
        </DialogActions>
      </RequestDialog>
    );
  }

  return (
    <RequestDialog
      title={REQUEST_COPY.cta}
      subtitle={REQUEST_COPY.terms(service.title, formatUsdc(service.price), service.deliveryDays)}
      onClose={onClose}
      isBusy={isSending}
    >
      <form onSubmit={(event) => void send(event)} className="space-y-5" noValidate>
        <TextArea
          label={REQUEST_COPY.need}
          placeholder={REQUEST_COPY.needPlaceholder}
          hint={REQUEST_COPY.needHelper}
          error={fieldError}
          value={requirements}
          maxLength={MAX_REQUIREMENTS}
          disabled={isSending}
          onChange={(value) => {
            setRequirements(value);
            setFieldError(null);
          }}
        />
        <div>
          <p className="mb-2 text-body font-semibold text-text-primary">{REQUEST_COPY.date}</p>
          <DatePicker
            aria-label={REQUEST_COPY.date}
            value={preferredDay}
            onChange={setPreferredDay}
            minDate={earliest}
          />
          <p className="mt-1 text-helper text-text-secondary">
            {REQUEST_COPY.dateHelper(formatDate(parseDay(earliest).toISOString()))}
          </p>
        </div>
        <p className="text-body font-semibold text-text-primary">{REQUEST_COPY.noCharge(name)}</p>
        {error && (
          <p role="alert" className="text-body font-medium text-danger">
            {error}{" "}
            {requestId && (
              <a href={requestRoute(requestId)} className="font-semibold underline">{REQUEST_COPY.view}</a>
            )}
          </p>
        )}
        <DialogActions>
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSending}>{REQUEST_COPY.cancel}</Button>
          <Button type="submit" loading={isSending}>{isSending ? REQUEST_COPY.sending : REQUEST_COPY.send}</Button>
        </DialogActions>
      </form>
    </RequestDialog>
  );
}
