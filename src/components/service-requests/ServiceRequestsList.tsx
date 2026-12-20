"use client";

import { useState } from "react";
import type { ServiceRequestDetails } from "@/types/service-request.types";
import { AcceptRequestDialog } from "./AcceptRequestDialog";
import { DeclineRequestDialog } from "./DeclineRequestDialog";
import { ServiceRequestCard } from "./ServiceRequestCard";

interface ServiceRequestsListProps {
  requests: ServiceRequestDetails[];
  onChanged: () => void;
}

/** Request cards and the dialogs that answer them. */
export function ServiceRequestsList({ requests, onChanged }: ServiceRequestsListProps): React.JSX.Element {
  // Keeps its own copy: an answered request can leave the list while the dialog still says why it failed
  const [open, setOpen] = useState<{ dialog: "accept" | "decline"; request: ServiceRequestDetails } | null>(null);
  const request = open && (requests.find((r) => r.id === open.request.id) ?? open.request);
  const close = (): void => setOpen(null);

  return (
    <>
      <ul className="space-y-4">
        {requests.map((item) => (
          <li key={item.id}>
            <ServiceRequestCard
              request={item}
              onAccept={() => setOpen({ dialog: "accept", request: item })}
              onDecline={() => setOpen({ dialog: "decline", request: item })}
            />
          </li>
        ))}
      </ul>
      {request && open.dialog === "accept" && (
        <AcceptRequestDialog request={request} onClose={close} onChanged={onChanged} />
      )}
      {request && open.dialog === "decline" && (
        <DeclineRequestDialog request={request} onClose={close} onChanged={onChanged} />
      )}
    </>
  );
}
