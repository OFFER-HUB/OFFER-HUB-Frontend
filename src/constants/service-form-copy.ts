import { SCOPE_COPY, SCOPE_ERROR, SCOPE_LIMITS } from "@/constants/scope-form-copy";
import { MIN_ORDER_AMOUNT } from "@/lib/fees";
import { formatUsdc } from "@/lib/money";

export const SERVICE_LIMITS = { ...SCOPE_LIMITS, formats: 10, formatLength: 20 } as const;

const MIN_PRICE_LABEL = formatUsdc(MIN_ORDER_AMOUNT);
const { min: MIN_DAYS, max: MAX_DAYS } = SERVICE_LIMITS.deliveryDays;

export const SERVICE_FORM_ERROR = {
  ...SCOPE_ERROR,
  price: `Price must be at least ${MIN_PRICE_LABEL}.`,
  deliveryDays: `Delivery time must be between ${MIN_DAYS} and ${MAX_DAYS} days.`,
  format: `Formats can have up to ${SERVICE_LIMITS.formatLength} characters each.`,
  formatsTooLong: "These formats are too long together. Remove one.",
} as const;

export const SERVICE_FORM_COPY = {
  ...SCOPE_COPY,
  create: {
    title: "Create a service",
    subtitle: "Package what you offer so clients know exactly what they get.",
    submit: "Publish service",
    submitting: "Publishing…",
    incomplete: "Complete the highlighted fields to publish.",
    failed: "We couldn't publish your service.",
  },
  edit: {
    title: "Edit service",
    subtitle: "Package what you offer so clients know exactly what they get.",
    submit: "Save changes",
    submitting: "Saving…",
    incomplete: "Complete the highlighted fields to save.",
    failed: "We couldn't save your service.",
  },
  sections: { basics: "Basics", package: "Your package", pricing: "Pricing" },
  title: {
    label: "Service title",
    placeholder: "e.g. Landing page in Next.js, mobile-first",
    hint: `At least ${SERVICE_LIMITS.title.min} characters.`,
  },
  description: {
    label: "Description",
    hint: `At least ${SERVICE_LIMITS.description.min} characters. Explain what you do and how you work.`,
  },
  deliverables: {
    label: "What's included",
    item: "Included item",
    placeholder: "e.g. Responsive landing page",
    add: "Add item",
    hint: `Each item the client receives. Up to ${SERVICE_LIMITS.listItems}.`,
    full: `Maximum ${SERVICE_LIMITS.listItems} items.`,
  },
  formats: {
    label: "File formats you deliver",
    placeholder: "e.g. SVG, PDF, Figma",
    hint: "Press Enter to add each one. Optional. Clients see them as one more included item.",
    full: `Maximum ${SERVICE_LIMITS.formats} formats.`,
    add: "Add format",
    remove: (format: string) => `Remove ${format}`,
    added: (format: string) => `${format} added`,
    removed: (format: string) => `${format} removed`,
  },
  deliveryDays: { label: "Delivery time", suffix: "days", hint: "Counted from when the client pays." },
  revisions: {
    ...SCOPE_COPY.revisions,
    hint: `How many times the client can ask for changes. Default ${SERVICE_LIMITS.revisions.default}.`,
  },
  review: {
    ...SCOPE_COPY.review,
    hint: (days: number) =>
      `The client has ${days} days to review each delivery (7 days for services over ${SCOPE_COPY.review.longFrom}). If they don't respond, you can claim the payment.`,
  },
  scopeNote: "This scope is copied to each order and can't change after the client pays.",
  price: { label: "Price (USDC)", hint: `Minimum ${MIN_PRICE_LABEL}.` },
  preview: {
    title: "How your service will look",
    open: "Preview service card",
    serviceTitle: "Your service title",
    description: "Your description shows here.",
  },
  hasOrders: "Changes apply to new requests only. Orders already created keep their scope.",
  loading: "Loading service…",
  loadFailed: "We couldn't load this service.",
  loadFailedBody: "Check your connection and try again.",
} as const;
