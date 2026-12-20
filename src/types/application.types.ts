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
  freelancer?: {
    id: string;
    username?: string | null;
    firstName?: string | null;
    lastName?: string | null;
    avatarUrl?: string | null;
    professionalTitle?: string | null;
  };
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

export interface UpdateApplicationStatusPayload {
  status: ApplicationStatus;
}

export interface ApplicationFilters {
  status?: ApplicationStatus;
  limit?: number;
  cursor?: string;
}
