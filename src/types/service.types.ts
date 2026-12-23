import type { ScopeMilestone } from "@/types/scope-milestone.types";
import type { Order } from "@/types/order.types";

// Backend uses UPPERCASE enums
export type ServiceStatus = "ACTIVE" | "PAUSED" | "ARCHIVED";

export type ServiceCategory =
  | "WEB_DEVELOPMENT"
  | "MOBILE_DEVELOPMENT"
  | "DESIGN"
  | "WRITING"
  | "MARKETING"
  | "VIDEO"
  | "MUSIC"
  | "DATA"
  | "OTHER";

export interface Service {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: ServiceCategory;
  price: string; // Decimal string from backend
  deliveryDays: number;
  /** The scope copied to each order. Services from before scopes existed have none of these three. */
  deliverables?: string[] | null;
  acceptanceCriteria?: { text: string }[] | null;
  revisionsIncluded?: number | null;
  /** File formats the buyer receives ("SVG"); empty or missing on older services */
  formats?: string[] | null;
  /** Paid in 2–5 milestones; none for a service paid in one release (OFFER-HUB-API#500). */
  milestones?: ScopeMilestone[] | null;
  status: ServiceStatus;
  totalOrders: number;
  averageRating: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServicePayload {
  title: string;
  description: string;
  category: ServiceCategory;
  /** Decimal string with 2 decimals. */
  price: string;
  deliveryDays: number;
  deliverables: string[];
  acceptanceCriteria: { text: string }[];
  revisionsIncluded: number;
  /** Sent in full: an empty list clears them. */
  formats: string[];
  /** Sent in full: an empty list removes the plan. */
  milestones: ScopeMilestone[];
}

export type UpdateServicePayload = Partial<CreateServicePayload>;

/** An order of one of the freelancer's services, from `GET /services/:id/orders`. */
export interface ServiceOrder extends Pick<Order, "id" | "status" | "late" | "claimable"> {
  clientId: string;
  clientName: string;
  /** Decimal string in USDC. */
  price: string;
  orderedAt: string;
}

/** A client's ask for a service, before an order exists. */
export type ServiceRequestStatus = "REQUESTED" | "ACCEPTED" | "DECLINED" | "CANCELLED" | "EXPIRED";
