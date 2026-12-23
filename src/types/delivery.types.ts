export type DeliveryStatus = "SUBMITTED" | "APPROVED" | "CHANGES_REQUESTED" | "DISPUTED" | "AUTO_APPROVED";

export interface DeliveryItem {
  id: string;
  kind: "PREVIEW" | "LINK" | "FINAL";
  name: string;
  mimeType: string | null;
  size: number | null;
  /** Links only. Files never carry an address. */
  url?: string;
  /** Fingerprint of a final package. */
  sha256?: string;
  /** A final package the viewer can't download yet. */
  locked: boolean;
}

export interface DeliveryCriterion {
  criterionId: string;
  /** Null when the order's scope no longer has it. */
  text: string | null;
  sellerChecked: boolean;
  clientFlagged: boolean;
  clientComment: string | null;
}

/** What the freelancer handed in. It never changes: a correction is the next number. */
export interface Delivery {
  id: string;
  number: number;
  status: DeliveryStatus;
  note: string;
  submittedAt: string;
  /** When the client approved it or asked for changes. */
  decidedAt: string | null;
  items: DeliveryItem[];
  criteria: DeliveryCriterion[];
  /** On an order paid in milestones, the milestone (its `id`) this delivery is for. */
  milestoneId?: string | null;
  /** When its final files opened to the client: the order or its milestone was paid. */
  unlockedAt?: string | null;
}

/** A short-lived link, or how long to wait while the API checks the file. */
export type DeliveryDownload = { url: string } | { retryAfterSeconds: number };

/** `code`: `FINAL_LOCKED`, `FINAL_HASH_MISMATCH`… */
export type DeliveryApiError = Error & { code?: string };
