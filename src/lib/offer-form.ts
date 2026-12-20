import { MIN_ORDER_AMOUNT } from "@/lib/fees";

/** Smallest budget: the freelancer must still net $10 after fees (see lib/fees). */
export const MIN_BUDGET = MIN_ORDER_AMOUNT;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
export const ALLOWED_DOC_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];
