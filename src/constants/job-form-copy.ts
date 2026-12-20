import { MIN_ORDER_AMOUNT } from "@/lib/fees";
import { formatUsdc } from "@/lib/money";

export const JOB_LIMITS = {
  title: { min: 10, max: 120 },
  description: { min: 50, max: 5000 },
  /** Characters of one deliverable or criterion. */
  line: { min: 3, max: 200 },
  listItems: 10,
  revisions: { default: 2, max: 5 },
  attachments: 5,
  attachmentBytes: 10 * 1024 * 1024,
} as const;

const MIN_BUDGET_LABEL = formatUsdc(MIN_ORDER_AMOUNT);
const LINE_RANGE = `${JOB_LIMITS.line.min} to ${JOB_LIMITS.line.max} characters.`;

export const JOB_FORM_ERROR = {
  title: `Title must be at least ${JOB_LIMITS.title.min} characters.`,
  titleLong: `Title can be up to ${JOB_LIMITS.title.max} characters.`,
  category: "Choose a category.",
  description: `Description must be at least ${JOB_LIMITS.description.min} characters.`,
  descriptionLong: `Description can be up to ${JOB_LIMITS.description.max} characters.`,
  noDeliverables: "Add at least one deliverable.",
  deliverable: `Each deliverable needs ${LINE_RANGE}`,
  noCriteria: "Add at least one acceptance criterion.",
  criterion: `Each criterion needs ${LINE_RANGE}`,
  repeated: "This criterion is repeated.",
  budget: `Budget must be at least ${MIN_BUDGET_LABEL}.`,
  decimals: "Use up to 2 decimals.",
  deadline: "Choose a date in the future.",
  tooManyFiles: `You can attach up to ${JOB_LIMITS.attachments} files.`,
  fileTooBig: (name: string) => `"${name}" is larger than 10 MB.`,
  fileType: (name: string) => `"${name}" is not an image, PDF, Word or text file.`,
} as const;

export const JOB_FORM_COPY = {
  create: {
    title: "Post a job",
    subtitle: "Describe the work, what you'll check before paying, and your budget.",
    submit: "Publish job",
    submitting: "Publishing…",
    incomplete: "Complete the highlighted fields to publish.",
    failed: "We couldn't publish your job.",
  },
  edit: {
    title: "Edit job",
    subtitle: "Change the work, what you'll check before paying, or your budget.",
    submit: "Save changes",
    submitting: "Saving…",
    incomplete: "Complete the highlighted fields to save.",
    failed: "We couldn't save your job.",
  },
  checkFields: "Check the highlighted fields.",
  signedOut: "Sign in again and retry.",
  cancel: "Cancel",
  dismiss: "Dismiss",
  sections: { basics: "Basics", scope: "Scope", terms: "Terms", attachments: "Attachments" },
  title: {
    label: "Job title",
    placeholder: "e.g. Logo and brand kit for a coffee shop",
    hint: `At least ${JOB_LIMITS.title.min} characters.`,
  },
  category: { label: "Category", placeholder: "Select a category" },
  description: {
    label: "Description",
    hint: `At least ${JOB_LIMITS.description.min} characters. Explain the context and goals.`,
  },
  scopeIntro: "What you'll get",
  deliverables: {
    label: "Deliverables",
    item: "Deliverable",
    placeholder: "e.g. Primary logo",
    add: "Add deliverable",
    hint: `List each thing the freelancer will hand over. Up to ${JOB_LIMITS.listItems}.`,
    full: `Maximum ${JOB_LIMITS.listItems} deliverables.`,
  },
  criteria: {
    label: "Acceptance criteria",
    item: "Acceptance criterion",
    placeholder: "e.g. Logo in SVG, PNG and PDF",
    add: "Add criterion",
    hint: "Write what the client will check before paying, e.g. 'Logo in SVG, PNG and PDF', 'Works on mobile 390px'.",
    full: `Maximum ${JOB_LIMITS.listItems} criteria.`,
  },
  examples: "Use an example",
  budget: { label: "Budget (USDC)", hint: `Minimum ${MIN_BUDGET_LABEL}.` },
  deadline: { label: "Deadline", hint: "Must be in the future." },
  revisions: {
    label: "Revision rounds",
    hint: `How many times you can ask for changes. Default ${JOB_LIMITS.revisions.default}.`,
    less: "One round less",
    more: "One round more",
  },
  review: {
    label: "Review window",
    value: (days: number) => `${days} days`,
    hint: (days: number) =>
      `You'll have ${days} days to review each delivery (7 days for jobs over ${formatUsdc(500)}). If you don't respond, the freelancer can claim the payment.`,
  },
  attachments: {
    add: "Add briefs or references",
    hint: `Images, PDF, docs · up to ${JOB_LIMITS.attachments} files, 10 MB each`,
    remove: (name: string) => `Remove ${name}`,
  },
  preview: {
    title: "How your job will look",
    open: "Preview job card",
    jobTitle: "Your job title",
    description: "Your description shows here.",
  },
  locked: "This job's scope is locked because you've chosen a proposal. It was copied to the order.",
  goToOrder: "Go to the order",
  loadFailed: "We couldn't load this job.",
  loadFailedBody: "Check your connection and try again.",
  uploadsFailed: (count: number) =>
    `Job published, but ${count} ${count === 1 ? "attachment" : "attachments"} failed. Add ${count === 1 ? "it" : "them"} again here.`,
  filesNotSaved: (count: number) =>
    `Your changes are saved, but ${count} ${count === 1 ? "attachment" : "attachments"} failed. Save again to retry.`,
} as const;
