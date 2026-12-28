import type { Application } from "@/types/application.types";

export type ProposalSort = "newest" | "price-asc" | "price-desc" | "delivery" | "rating";
export type ProposalFilter = "all" | "shortlisted";

/** What the proposal costs: its own price, or the job budget when it asks for none. */
export function proposalPrice(proposal: Application, budget: string | number): number {
  return Number(proposal.proposedRate || budget);
}

/** Days the freelancer asks for, or the job's own. Null when neither is known. */
export function proposalDays(proposal: Application, jobDays?: number | null): number | null {
  return proposal.proposedDeliveryDays ?? jobDays ?? null;
}

/** A freelancer with no completed order on OfferHub: the badge "New" replaces the metrics. */
export const isNewFreelancer = (proposal: Application): boolean => (proposal.freelancer?.completedOrders ?? 0) === 0;

/** Missing values go last whatever the direction. */
function byNumber(a: number | null, b: number | null, direction: 1 | -1): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a - b) * direction;
}

/**
 * The proposals as the client compares them: filtered to the shortlist or not,
 * then sorted. Ties keep the newest first.
 */
export function compareProposals(
  proposals: Application[],
  { sort, filter, budget, jobDays }: { sort: ProposalSort; filter: ProposalFilter; budget: string | number; jobDays?: number | null }
): Application[] {
  const newest = [...proposals].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const shown = filter === "shortlisted" ? newest.filter((p) => p.status === "SHORTLISTED") : newest;
  if (sort === "newest") return shown;
  return [...shown].sort((a, b) => {
    switch (sort) {
      case "price-asc":
        return proposalPrice(a, budget) - proposalPrice(b, budget);
      case "price-desc":
        return proposalPrice(b, budget) - proposalPrice(a, budget);
      case "delivery":
        return byNumber(proposalDays(a, jobDays), proposalDays(b, jobDays), 1);
      case "rating":
        return byNumber(a.freelancer?.averageRating ?? null, b.freelancer?.averageRating ?? null, -1);
    }
  });
}
