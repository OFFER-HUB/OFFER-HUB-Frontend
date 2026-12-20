import type { ServiceRequestStatus } from "@/types/service.types";

export type ServiceRequestRole = "client" | "freelancer";

export interface ServiceRequestParty {
  id: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
}

/** A client's ask for a service. The order only exists once the freelancer accepts. */
export interface ServiceRequest {
  id: string;
  serviceId: string;
  clientId: string;
  requirements: string;
  proposedDeadline: string | null;
  /** Decimal string in USDC: the price when the client asked. */
  priceAtRequest: string;
  status: ServiceRequestStatus;
  expiresAt: string;
  acceptedDeliveryDate: string | null;
  declineReason: string | null;
  orderId: string | null;
  createdAt: string;
}

/** A request read from a list or by id, with its service and both people. */
export interface ServiceRequestDetails extends ServiceRequest {
  service: {
    id: string;
    title: string;
    price: string;
    deliveryDays: number;
    status: string;
    user: ServiceRequestParty;
  };
  client: ServiceRequestParty;
}

export interface CreateServiceRequestPayload {
  requirements: string;
  proposedDeadline?: string;
}

export interface AcceptServiceRequestPayload {
  deliveryDate?: string;
  /** Accept at today's price when it changed after the client asked. */
  confirmPrice?: boolean;
}

export interface AcceptServiceRequestResult {
  request: ServiceRequest;
  order: { id: string; status: string; paymentDueAt?: string | null };
}

/** An error the UI reacts to, e.g. `REQUEST_ALREADY_OPEN`. */
export type ServiceRequestApiError = Error & {
  code?: string;
  status?: number;
  details?: { requestId?: string };
};
