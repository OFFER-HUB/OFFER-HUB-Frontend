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

export interface Attachment {
  id: string;
  file: File;
  preview?: string;
  type: "image" | "document";
  displaySize?: number;
}

export interface OfferAttachmentData {
  name: string;
  size: number;
  type: "image" | "document";
}

export interface OfferFormData {
  title: string;
  description: string;
  budget: string;
  category: string;
  deadline: string;
}

export interface FormErrors {
  title?: string;
  description?: string;
  budget?: string;
  category?: string;
  deadline?: string;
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
  applicants: Applicant[];
  attachments?: OfferAttachmentData[];
}
