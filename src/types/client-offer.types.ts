/**
 * Client offer management types
 */

export type OfferStatus =
  | "ACTIVE"
  | "PENDING"
  | "HIRING"
  | "FILLED"
  | "CLOSED"
  /** Legacy: jobs hired before `FILLED` existed. */
  | "COMPLETED"
  | "EXPIRED";

export interface OfferAttachmentData {
  name: string;
  size: number;
  type: "image" | "document";
}

export interface Applicant {
  id: string;
  name: string;
  avatar: string;
  title: string;
  rating: number;
  hourlyRate: number;
  proposalDate: string;
  coverLetter: string;
}

export interface ClientOffer {
  id: string;
  title: string;
  category: string;
  budget: number;
  deadline: string;
  status: OfferStatus;
  applicants: number;
  createdAt: string;
}

export interface ClientOfferDetail extends Omit<ClientOffer, "applicants"> {
  description: string;
  /** Days to deliver, when the job has a scope. */
  deliveryDays?: number | null;
  /** How many milestones the job is paid in; 0 for one release (OFFER-HUB-API#500). */
  milestoneCount?: number;
  applicants: Applicant[];
  attachments?: OfferAttachmentData[];
}
