import { formatUsdc } from "@/lib/money";
import { MILESTONE_LIMITS } from "@/lib/scope/milestones";

/** UI copy of a job's or a service's milestone plan (OFFER-HUB-API#500). */
export const MILESTONE_FORM_COPY = {
  label: "Pay in milestones",
  hint: "Split the work into 2 to 5 parts. Each one is delivered, reviewed and paid on its own, in order.",
  unavailable: `Orders of ${formatUsdc(MILESTONE_LIMITS.minTotal)} or more can be paid in milestones.`,
  item: (position: number) => `Milestone ${position}`,
  title: { label: "Title", placeholder: "e.g. Wireframes" },
  amount: { label: "Amount" },
  dueInDays: { label: "Due in days", hint: "Counted from the day the order is paid." },
  criteria: {
    label: "Acceptance criteria it covers",
    empty: "Write the acceptance criteria above first.",
    takenBy: (position: number) => `In milestone ${position}`,
  },
  add: "Add milestone",
  remove: (position: number) => `Remove milestone ${position}`,
  full: `Maximum ${MILESTONE_LIMITS.count.max} milestones.`,
  assigned: (assigned: string, total: string) => `${assigned} of ${total} assigned`,
  left: (amount: string) => `${amount} left`,
  over: (amount: string) => `${amount} over the total`,
  unassigned: (count: number) => `${count} acceptance ${count === 1 ? "criterion is" : "criteria are"} in no milestone yet.`,
  preview: {
    heading: "Paid in milestones",
    row: (position: number, title: string, amount: string, days: number) =>
      `${position}. ${title || "Untitled"} · ${amount} · day ${days}`,
  },
} as const;
