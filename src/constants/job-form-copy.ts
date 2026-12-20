import { SCOPE_COPY, SCOPE_ERROR, SCOPE_LIMITS } from "@/constants/scope-form-copy";
import { MIN_ORDER_AMOUNT } from "@/lib/fees";
import { formatUsdc } from "@/lib/money";

export const JOB_LIMITS = { ...SCOPE_LIMITS, attachments: 5, attachmentBytes: 10 * 1024 * 1024 } as const;

const MIN_BUDGET_LABEL = formatUsdc(MIN_ORDER_AMOUNT);

export const JOB_FORM_ERROR = {
  ...SCOPE_ERROR,
  budget: `Budget must be at least ${MIN_BUDGET_LABEL}.`,
  deadline: "Choose a date in the future.",
  tooManyFiles: `You can attach up to ${JOB_LIMITS.attachments} files.`,
  fileTooBig: (name: string) => `"${name}" is larger than 10 MB.`,
  fileType: (name: string) => `"${name}" is not an image, PDF, Word or text file.`,
} as const;

export const JOB_FORM_COPY = {
  ...SCOPE_COPY,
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
  dismiss: "Dismiss",
  sections: { basics: "Basics", scope: "Scope", terms: "Terms", attachments: "Attachments" },
  title: {
    label: "Job title",
    placeholder: "e.g. Logo and brand kit for a coffee shop",
    hint: `At least ${JOB_LIMITS.title.min} characters.`,
  },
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
  budget: { label: "Budget (USDC)", hint: `Minimum ${MIN_BUDGET_LABEL}.` },
  deadline: { label: "Deadline", hint: "Must be in the future." },
  revisions: {
    ...SCOPE_COPY.revisions,
    hint: `How many times you can ask for changes. Default ${JOB_LIMITS.revisions.default}.`,
  },
  review: {
    ...SCOPE_COPY.review,
    hint: (days: number) =>
      `You'll have ${days} days to review each delivery (7 days for jobs over ${SCOPE_COPY.review.longFrom}). If you don't respond, the freelancer can claim the payment.`,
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
