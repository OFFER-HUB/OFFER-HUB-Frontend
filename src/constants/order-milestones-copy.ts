/** UI copy of an order paid in milestones (OFFER-HUB-API#500). */
export type MilestoneStage = "paid" | "delivered" | "claimable" | "late" | "current" | "upcoming";

export const ORDER_MILESTONES_COPY = {
  title: "Milestones",
  progress: (released: number, count: number) => `${released} of ${count} paid`,
  position: (position: number, count: number) => `Milestone ${position} of ${count}`,
  stage: {
    paid: "Paid",
    delivered: "Delivered",
    claimable: "Ready to claim",
    late: "Late",
    current: "In progress",
    upcoming: "Up next",
  } satisfies Record<MilestoneStage, string>,
  amount: "Amount",
  youReceive: "You receive",
  freelancerReceives: "Freelancer receives",
  due: "Due",
  wasDue: "Was due",
  criteria: "Checked against",
  /** Under the banner and the action panel title. */
  current: (name: string) => `Now: ${name}`,
  claim: (title: string, amount: string) => `Claiming pays ${title}: ${amount}. The next milestone starts after it.`,
  lateRefund: (count: number, amount: string) =>
    count === 1
      ? `A late refund returns the milestone not paid yet (${amount}).`
      : `A late refund returns the ${count} milestones not paid yet (${amount}), one signature each: sign, then sign again until every one is refunded.`,
  release: (title: string) => `Releasing pays ${title} only. The next milestone starts after it.`,
  deliveries: {
    group: (position: number, count: number, title: string) => `Milestone ${position} of ${count}: ${title}`,
    paid: "Paid: its final files are open to the client.",
    none: "No deliveries for this milestone yet.",
    other: "Other deliveries",
  },
  handOver: (title: string, next: string, due: string | null) =>
    `Milestone released: ${title}. Next: ${next}${due ? `, due ${due}` : ""}.`,
  milestonesDropped:
    "This proposal's price differs from the job budget, so the order is paid in one release instead of milestones.",
} as const;
