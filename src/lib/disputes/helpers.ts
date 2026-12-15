import {
  DISPUTE_STATUS_LABELS,
  type Dispute,
  type DisputeComment,
  type DisputeStatus,
} from "@/types/dispute.types";
import type { EvidenceUploadItem } from "@/components/disputes/EvidenceItem";

const DISPUTE_ELIGIBLE_STATUSES = ["active", "in_progress", "completed"];

export function isOfferEligibleForDispute(_offerId: string, offerStatus: string): boolean {
  return DISPUTE_ELIGIBLE_STATUSES.includes(offerStatus);
}

/** Status tabs of the dispute lists, shared by the client and freelancer flows. */
export const DISPUTE_STATUS_FILTERS = [
  "all",
  "open",
  "under_review",
  "resolved",
  "closed",
] as const;

export type DisputeStatusFilter = (typeof DISPUTE_STATUS_FILTERS)[number];

export function getDisputeTabLabel(status: DisputeStatusFilter): string {
  return status === "all" ? "All" : DISPUTE_STATUS_LABELS[status];
}

export const DISPUTE_STATUS_COLORS: Record<DisputeStatus, string> = {
  open: "bg-warning/20 text-warning",
  under_review: "bg-primary/20 text-primary",
  resolved: "bg-success/20 text-success",
  closed: "bg-text-secondary/20 text-text-secondary",
};

export const DISPUTE_COMMENT_ROLE_COLORS: Record<DisputeComment["authorRole"], string> = {
  client: "bg-secondary/10 border-secondary/20",
  freelancer: "bg-primary/10 border-primary/20",
  admin: "bg-warning/10 border-warning/20",
};

export const DISPUTE_COMMENT_ROLE_LABELS: Record<DisputeComment["authorRole"], string> = {
  client: "Client",
  freelancer: "Freelancer",
  admin: "Support",
};

/** Minimum length the freelancer/client must write before a dispute can be opened. */
export const DISPUTE_DESCRIPTION_MIN_LENGTH = 50;

export interface DisputeFormValues {
  orderId: string;
  reason: string;
  description: string;
}

/** Validation shared by the client and freelancer "open a dispute" forms. */
export function validateDisputeForm(values: DisputeFormValues): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!values.orderId) {
    errors.order = "Please select an order";
  }
  if (!values.reason) {
    errors.reason = "Please select a reason";
  }
  if (!values.description.trim()) {
    errors.description = "Please provide a description";
  } else if (values.description.trim().length < DISPUTE_DESCRIPTION_MIN_LENGTH) {
    errors.description = `Description must be at least ${DISPUTE_DESCRIPTION_MIN_LENGTH} characters`;
  }

  return errors;
}

/** Maps the evidence attached to a loaded dispute back to the uploader item shape. */
export function toEvidenceUploadItems(dispute: Dispute): EvidenceUploadItem[] {
  return dispute.evidence.map((file) => ({
    localId: file.id,
    evidence: file,
    name: file.name,
    type: file.type,
    size: file.size,
    description: file.description ?? "",
    uploadedAt: file.uploadedAt,
    previewUrl: file.url,
    progress: 100,
    status: "uploaded",
  }));
}
