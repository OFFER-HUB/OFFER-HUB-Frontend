"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ANSWER_COPY, DECLINE_REASONS, MAX_DECLINE_MESSAGE } from "@/constants/service-requests-copy";
import { useServiceRequestActions } from "@/hooks/useServiceRequestActions";
import type { ServiceRequestDetails } from "@/types/service-request.types";
import { DialogActions, RequestDialog, TextArea } from "./RequestDialog";
import { RadioOption } from "./RadioOption";

interface DeclineRequestDialogProps {
  request: ServiceRequestDetails;
  onClose: () => void;
  onChanged: () => void;
}

/** Declining needs a reason, which the client reads. */
export function DeclineRequestDialog({ request, onClose, onChanged }: DeclineRequestDialogProps): React.JSX.Element {
  const { decline, isPending, error } = useServiceRequestActions(onChanged);
  const [reason, setReason] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function confirm(): Promise<void> {
    if (!reason) return;
    // The client has no use for a bare "Other" when there is a message
    const text = message.trim();
    const parts = reason === "Other" && text ? [text] : [`${reason}.`, text];
    if (await decline(request.id, parts.filter(Boolean).join(" "))) onClose();
  }

  return (
    <RequestDialog title={ANSWER_COPY.declineTitle} onClose={onClose} isBusy={isPending}>
      <fieldset disabled={isPending}>
        <legend className="text-body font-semibold text-text-primary">{ANSWER_COPY.reason}</legend>
        {DECLINE_REASONS.map((option) => (
          <RadioOption
            key={option}
            name="decline-reason"
            label={option}
            checked={reason === option}
            onChange={() => setReason(option)}
          />
        ))}
      </fieldset>
      <TextArea
        label={ANSWER_COPY.message}
        hint={ANSWER_COPY.messageHelper}
        value={message}
        maxLength={MAX_DECLINE_MESSAGE}
        rows={3}
        disabled={isPending}
        onChange={setMessage}
      />
      {error && <p role="alert" className="text-body font-medium text-danger">{error}</p>}
      <DialogActions>
        <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>{ANSWER_COPY.cancel}</Button>
        <Button type="button" loading={isPending} disabled={!reason} onClick={() => void confirm()}>
          {isPending ? ANSWER_COPY.declining : ANSWER_COPY.confirmDecline}
        </Button>
      </DialogActions>
    </RequestDialog>
  );
}
