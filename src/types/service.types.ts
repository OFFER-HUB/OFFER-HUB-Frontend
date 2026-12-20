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

export interface ServiceFormData {
  title: string;
  description: string;
  category: ServiceCategory | "";
  price: number; // Form uses number, convert to string when sending to API
  deliveryDays: number;
}

export interface ServiceFormErrors {
  title?: string;
  description?: string;
  category?: string;
  price?: string;
  deliveryDays?: string;
}

export interface Service {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: ServiceCategory;
  price: string; // Decimal string from backend
  deliveryDays: number;
  status: ServiceStatus;
  totalOrders: number;
  averageRating: string | null;
  createdAt: string;
  updatedAt: string;
}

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
