import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import { formatUsdc } from "@/lib/money";
import { isNewFreelancer, proposalDays } from "@/lib/proposals/compare";
import type { Application } from "@/types/application.types";

/** What a row of the comparison shows, as text. Missing values read "—". */
export interface ProposalFacts {
  name: string;
  title: string | null;
  price: string;
  /** "Job budget" when the proposal asks for no price of its own. */
  priceNote: string | null;
  delivery: string;
  rating: string;
  completed: string;
  onTime: string;
  isNew: boolean;
  isUnavailable: boolean;
}

export function proposalFacts(proposal: Application, budget: string | number, jobDays?: number | null): ProposalFacts {
  const { freelancer } = proposal;
  const isNew = isNewFreelancer(proposal);
  const days = proposalDays(proposal, jobDays);
  const rating = freelancer?.averageRating;
  const onTime = freelancer?.onTimeRate;
  return {
    name: freelancer ? getMarketplaceUserDisplayName(freelancer) : COPY.unavailable,
    title: freelancer?.professionalTitle?.trim() || null,
    price: formatUsdc(proposal.proposedRate || budget),
    priceNote: proposal.proposedRate ? null : COPY.jobBudget,
    delivery: days === null ? COPY.none : COPY.days(days),
    rating: isNew || rating === null || rating === undefined ? COPY.none : `${rating.toFixed(1)} (${freelancer?.totalReviews ?? 0})`,
    completed: isNew ? COPY.none : String(freelancer?.completedOrders ?? 0),
    onTime: isNew || onTime === null || onTime === undefined ? COPY.none : `${Math.round(onTime * 100)}%`,
    isNew,
    isUnavailable: !freelancer,
  };
}

/** The client can still act on it: shortlist, choose or decline. */
export const isOpenProposal = (proposal: Application): boolean =>
  proposal.status === "PENDING" || proposal.status === "SHORTLISTED";
