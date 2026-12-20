import { formatUsdc } from "@/lib/money";

/** What a job and a service have in common: who does what, and what is checked before paying. */
export const SCOPE_LIMITS = {
  title: { min: 10, max: 120 },
  description: { min: 50, max: 5000 },
  /** Characters of one deliverable or criterion. */
  line: { min: 3, max: 200 },
  listItems: 10,
  revisions: { default: 2, max: 5 },
  deliveryDays: { min: 1, max: 365 },
} as const;

const LINE_RANGE = `${SCOPE_LIMITS.line.min} to ${SCOPE_LIMITS.line.max} characters.`;

export const SCOPE_ERROR = {
  title: `Title must be at least ${SCOPE_LIMITS.title.min} characters.`,
  titleLong: `Title can be up to ${SCOPE_LIMITS.title.max} characters.`,
  category: "Choose a category.",
  description: `Description must be at least ${SCOPE_LIMITS.description.min} characters.`,
  descriptionLong: `Description can be up to ${SCOPE_LIMITS.description.max} characters.`,
  noDeliverables: "Add at least one deliverable.",
  deliverable: `Each deliverable needs ${LINE_RANGE}`,
  noCriteria: "Add at least one acceptance criterion.",
  criterion: `Each criterion needs ${LINE_RANGE}`,
  repeated: "This criterion is repeated.",
  decimals: "Use up to 2 decimals.",
} as const;

export const SCOPE_COPY = {
  checkFields: "Check the highlighted fields.",
  signedOut: "Sign in again and retry.",
  cancel: "Cancel",
  category: { label: "Category", placeholder: "Select a category" },
  criteria: {
    label: "Acceptance criteria",
    item: "Acceptance criterion",
    placeholder: "e.g. Logo in SVG, PNG and PDF",
    add: "Add criterion",
    hint: "Write what the client will check before paying, e.g. 'Logo in SVG, PNG and PDF', 'Works on mobile 390px'.",
    full: `Maximum ${SCOPE_LIMITS.listItems} criteria.`,
  },
  examples: "Use an example",
  revisions: { label: "Revision rounds", less: "One round less", more: "One round more" },
  review: {
    label: "Review window",
    value: (days: number) => `${days} days`,
    longFrom: formatUsdc(500),
  },
} as const;
