export type ApplicationStatus =
  | 'PENDING'
  | 'SHORTLISTED'
  | 'CHOSEN'
  | 'ON_HOLD'
  | 'HIRED'
  /** Old name of `HIRED`, from API versions before it was renamed. */
  | 'ACCEPTED'
  | 'REJECTED'
  | 'WITHDRAWN';

/** Proposals with a live order behind them. */
export const ORDER_PROPOSAL_STATUSES: ReadonlySet<ApplicationStatus> = new Set<ApplicationStatus>([
  'CHOSEN',
  'HIRED',
  'ACCEPTED',
]);

/**
 * The freelancer behind a proposal: their public profile and, on the client's
 * list of a job's proposals, their track record. Never an email.
 */
export interface ProposalFreelancer {
  id: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  professionalTitle?: string | null;
  averageRating?: number | null;
  totalReviews?: number;
  completedOrders?: number;
  /** Share of measured orders delivered on time, 0 to 1; null before any. */
  onTimeRate?: number | null;
}

export interface Application {
  id: string;
  offerId: string;
  freelancerId: string;
  coverLetter: string;
  proposedRate?: string;
  status: ApplicationStatus;
  /** The order created when the client chose this proposal. Missing on older API versions. */
  orderId?: string | null;
  createdAt: string;
  updatedAt: string;
  /** Days the freelancer asks for; null when they kept the job's. */
  proposedDeliveryDays?: number | null;
  freelancer?: ProposalFreelancer;
  offer?: {
    id: string;
    title: string;
    budget: string;
    userId: string;
  };
}

export interface CreateApplicationPayload {
  coverLetter: string;
  proposedRate?: string;
}

/** Declining is the only status the client sets here; choosing has its own endpoint. */
export interface UpdateApplicationStatusPayload {
  status: 'REJECTED';
}

/** The answer to choosing a proposal: its order, waiting for payment. */
export interface ChooseApplicationResult {
  application: { id: string; status: ApplicationStatus };
  order: { id: string; status: string; paymentDueAt: string | null };
  onHoldCount: number;
  /** The job had milestones but the proposal asks for another amount, so the order is paid in one release. */
  milestonesDropped?: boolean;
}

/** An application error the UI reacts to, e.g. `OFFER_NOT_OPEN`. */
export type ApplicationApiError = Error & { code?: string; status?: number };

export interface ApplicationFilters {
  status?: ApplicationStatus;
  limit?: number;
  cursor?: string;
}
