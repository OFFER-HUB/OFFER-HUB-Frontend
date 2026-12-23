/** Copy of choosing a proposal and of what happens to the job until it is paid. */
export const CHOOSE_COPY = {
  title: (name: string) => `Choose ${name}?`,
  body: "You'll have 72 hours to lock the payment. Other proposals are kept on hold until then.",
  detail:
    "The freelancer starts once the payment is secured in the contract. If you don't pay in time, the job reopens and other proposals become active again.",
  cancel: "Cancel",
  confirm: "Choose and continue to payment",
  confirming: "Choosing…",
  /** Before choosing: the job is paid in milestones and this proposal asks for another amount. */
  milestonesWillDrop:
    "This job is paid in milestones, but this proposal's price differs from the budget. The order will be paid in one release.",
  /** After choosing, when the API says the milestones were left out. */
  milestonesDropped:
    "Proposal chosen. Its price differs from the job budget, so the order is paid in one release instead of milestones.",
  goToOrder: "Go to the order",
} as const;

export const CHOOSE_ERROR = {
  jobNotOpen: "This job already has a chosen proposal.",
  proposalGone: "This proposal is no longer available.",
  forbidden: "Only the client who posted this job can choose a proposal.",
  generic: "We couldn't choose this proposal. Try again.",
} as const;

export const HIRING_COPY = {
  title: (name: string, dueAt: string | null) =>
    dueAt ? `You chose ${name}. Lock the payment by ${dueAt} to start.` : `You chose ${name}. Lock the payment to start.`,
  goToOrder: "Go to order",
  reopenedByExpiry: "The payment window expired. Your job is open again.",
  reopenedByClient: (name: string) => `You cancelled the order with ${name}. Your job is open again.`,
  reopenedByFreelancer: (name: string) => `${name} withdrew their proposal. Your job is open again.`,
  reopenedBody: "Proposals that were on hold are active again. You can choose any of them.",
  dismiss: "Dismiss",
} as const;
