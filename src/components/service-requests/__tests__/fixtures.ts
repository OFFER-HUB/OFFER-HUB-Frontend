import type { MarketplaceService } from "@/lib/api/marketplace";
import type { ServiceRequestDetails } from "@/types/service-request.types";

export const NOW = new Date("2026-11-25T10:00:00Z");
export const inHours = (hours: number): string => new Date(NOW.getTime() + hours * 3_600_000).toISOString();

const LAURA = { id: "usr_laura", username: "laura", firstName: "Laura", lastName: "Méndez", avatarUrl: null };
const MATEO = { id: "usr_mateo", username: "mateo", firstName: "Mateo", lastName: "Ruiz", avatarUrl: null };

export const SERVICE = {
  id: "svc_1",
  userId: LAURA.id,
  title: "Landing page",
  price: "280.00",
  deliveryDays: 5,
  status: "ACTIVE",
  user: { ...LAURA, country: null },
} as MarketplaceService;

export function buildRequest(overrides: Partial<ServiceRequestDetails> = {}): ServiceRequestDetails {
  return {
    id: "srq_1",
    serviceId: "svc_1",
    clientId: MATEO.id,
    requirements: "A landing page for our cafe, with three sections.",
    proposedDeadline: null,
    priceAtRequest: "280.00",
    status: "REQUESTED",
    expiresAt: inHours(40),
    acceptedDeliveryDate: null,
    declineReason: null,
    orderId: null,
    createdAt: inHours(-8),
    service: { id: "svc_1", title: "Landing page", price: "280.00", deliveryDays: 5, status: "ACTIVE", user: LAURA },
    client: MATEO,
    ...overrides,
  };
}
