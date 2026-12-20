import type { UserMode } from "@/stores/mode-store";

/** UI words for API concepts. Source of truth: docs/standards/glossary.md */
export const MODE_LABEL: Record<UserMode, "Hiring" | "Working"> = {
  client: "Hiring",
  freelancer: "Working",
};

export const ROLE_LABEL = { buyer: "Client", seller: "Freelancer" } as const;
export type OrderRole = keyof typeof ROLE_LABEL;

export const OBJECT_LABEL = {
  job: "Job",
  jobs: "Jobs",
  service: "Service",
  proposal: "Proposal",
  request: "Request",
  order: "Order",
  delivery: "Delivery",
  milestone: "Milestone",
  dispute: "Dispute",
} as const;
