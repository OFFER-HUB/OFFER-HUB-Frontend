"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";
import { ANSWER_COPY } from "@/constants/service-requests-copy";
import { useServiceRequestActions } from "@/hooks/useServiceRequestActions";
import { dayFromNow, dayToIso, parseDay } from "@/lib/calendar-day";
import { formatDate } from "@/lib/date-formatters";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { formatUsdc } from "@/lib/money";
import type { ServiceRequestDetails } from "@/types/service-request.types";
import { DialogActions, RequestDialog } from "./RequestDialog";
import { RadioOption } from "./RadioOption";

interface RequestDialogProps {
  request: ServiceRequestDetails;
  onClose: () => void;
  onChanged: () => void;
}

/** Accepting creates the order, with the service's delivery days or another date. */
export function AcceptRequestDialog({ request, onClose, onChanged }: RequestDialogProps): React.JSX.Element {
  const { accept, isPending, error } = useServiceRequestActions(onChanged);
  const { service } = request;
  const earliest = dayFromNow(service.deliveryDays);
  const [isOtherDate, setIsOtherDate] = useState(false);
  const [day, setDay] = useState(earliest);
  const isPriceChanged = Number(service.price) !== Number(request.priceAtRequest);

  return (
    <RequestDialog title={ANSWER_COPY.acceptTitle} onClose={onClose} isBusy={isPending}>
      <p className="text-body text-text-primary">
        {ANSWER_COPY.acceptBody(getMarketplaceUserDisplayName(request.client, "the client"))}
      </p>
      {request.proposedDeadline && (
        <p className="text-helper text-text-secondary">{ANSWER_COPY.wantedBy(formatDate(request.proposedDeadline))}</p>
      )}
      {isPriceChanged && (
        <p className="text-body font-semibold text-tone-warning-fg">
          {ANSWER_COPY.priceChanged(formatUsdc(service.price), formatUsdc(request.priceAtRequest))}
        </p>
      )}

      <fieldset disabled={isPending}>
        <legend className="text-body font-semibold text-text-primary">{ANSWER_COPY.delivery}</legend>
        <RadioOption
          name="delivery"
          label={ANSWER_COPY.deliverBy(formatDate(parseDay(earliest).toISOString()))}
          checked={!isOtherDate}
          onChange={() => setIsOtherDate(false)}
        />
        <RadioOption
          name="delivery"
          label={ANSWER_COPY.proposeDate}
          checked={isOtherDate}
          onChange={() => setIsOtherDate(true)}
        />
        {isOtherDate && (
          <DatePicker aria-label={ANSWER_COPY.proposeDate} value={day} onChange={setDay} minDate={earliest} />
        )}
      </fieldset>

      {error && <p role="alert" className="text-body font-medium text-danger">{error}</p>}
      <DialogActions>
        <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>{ANSWER_COPY.cancel}</Button>
        <Button
          type="button"
          loading={isPending}
          onClick={() =>
            void accept(request.id, {
              ...(isOtherDate && { deliveryDate: dayToIso(day) }),
              ...(isPriceChanged && { confirmPrice: true }),
            })
          }
        >
          {isPending ? ANSWER_COPY.accepting : ANSWER_COPY.confirmAccept}
        </Button>
      </DialogActions>
    </RequestDialog>
  );
}
