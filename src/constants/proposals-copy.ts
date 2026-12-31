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

/** The job page's list of proposals: compare, shortlist, choose (H-03). */
export const PROPOSALS_COPY = {
  title: (count: number) => `Proposals (${count})`,
  helper: "Compare freelancers and shortlist the ones you like. Choosing one gives you 72 hours to pay.",
  filter: { label: "Show", all: "All", shortlisted: (count: number) => `Shortlisted (${count})` },
  sort: {
    label: "Sort by",
    options: [
      { value: "newest", label: "Newest" },
      { value: "price-asc", label: "Price: low to high" },
      { value: "price-desc", label: "Price: high to low" },
      { value: "delivery", label: "Delivery: fastest" },
      { value: "rating", label: "Rating: highest" },
    ],
  },
  sortAndFilter: "Sort & filter",
  columns: { freelancer: "Freelancer", price: "Price", delivery: "Delivery", rating: "Rating", completed: "Completed", onTime: "On time", actions: "Actions" },
  jobBudget: "Job budget",
  days: (days: number) => `${days} day${days === 1 ? "" : "s"}`,
  none: "—",
  newBadge: "New",
  newTooltip: "No completed orders on OfferHub yet.",
  shortlist: "Shortlist",
  shortlisted: "Shortlisted",
  choose: "Choose",
  menu: (name: string) => `More actions for ${name}`,
  viewProfile: "View profile",
  message: "Message",
  notAFit: "Not a fit",
  notAFitConfirm: {
    title: "Mark as not a fit?",
    body: (name: string) => `${name} will be told the client chose not to continue with their proposal.`,
    cancel: "Cancel",
    confirm: "Mark as not a fit",
  },
  unavailable: "Freelancer unavailable",
  rowError: "We couldn't update this proposal. Try again.",
  loading: "Loading proposals…",
  loadError: "We couldn't load the proposals.",
  loadErrorHint: "Check your connection and try again.",
  retry: "Try again",
  empty: {
    title: "No proposals yet",
    message: "We'll notify you when freelancers apply. Share your job to get more proposals.",
    copy: "Copy job link",
    copied: "Link copied",
  },
  emptyShortlist: "You haven't shortlisted anyone yet.",
  profileLink: (name: string) => `${name}'s profile (opens in a new tab)`,
} as const;

/** The freelancer's side after sending a proposal (H-07). */
export const APPLIED_COPY = {
  title: "Your proposal",
  sent: "Proposal sent.",
  viewProposal: "View proposal",
  goToOrder: "Go to your order",
} as const;
