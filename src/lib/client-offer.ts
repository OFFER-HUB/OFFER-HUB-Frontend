import type { Offer, OfferCategory, OfferAttachment } from "@/lib/api/offers";
import type {
  ClientOffer,
  ClientOfferDetail,
  FilterStatus,
  OfferStatus,
} from "@/types/client-offer.types";

/**
 * Maps the backend `Offer` shape into the frontend `ClientOffer` used by the
 * client offers list. Lives here so the transform is defined once instead of
 * being repeated in every page that renders offers.
 */
export function mapApiOfferToClientOffer(offer: Offer): ClientOffer {
  return {
    id: offer.id,
    title: offer.title,
    category: categoryLabel(offer.category),
    budget: parseFloat(offer.budget),
    deadline: offer.deadline.split("T")[0],
    status: offer.status.toLowerCase() as OfferStatus,
    applicants: offer.applicantsCount,
    createdAt: offer.createdAt.split("T")[0],
  };
}

/**
 * Maps the backend `Offer` shape into the frontend `ClientOfferDetail` used by
 * the client offer detail page.
 */
export function mapApiOfferToDetail(
  apiOffer: Offer
): ClientOfferDetail & { apiAttachments: OfferAttachment[] } {
  return {
    id: apiOffer.id,
    title: apiOffer.title,
    description: apiOffer.description,
    category: categoryLabel(apiOffer.category),
    budget: parseFloat(apiOffer.budget),
    deadline: apiOffer.deadline.split("T")[0],
    status: apiOffer.status.toLowerCase() as OfferStatus,
    createdAt: apiOffer.createdAt.split("T")[0],
    applicants: [], // TODO: Will be populated when applicants feature is added
    hiredFreelancer: undefined,
    attachments: undefined,
    apiAttachments: apiOffer.attachments,
  };
}

/** Backend category key -> human-readable label. Single source of truth. */
export const OFFER_CATEGORY_LABELS: Record<OfferCategory, string> = {
  WEB_DEVELOPMENT: "Web Development",
  MOBILE_DEVELOPMENT: "Mobile Development",
  DESIGN: "Design & Creative",
  WRITING: "Writing & Translation",
  MARKETING: "Marketing & Sales",
  VIDEO: "Video & Animation",
  MUSIC: "Music & Audio",
  DATA: "Data & Analytics",
  OTHER: "Other",
};

function categoryLabel(category: OfferCategory): string {
  return OFFER_CATEGORY_LABELS[category] ?? category;
}

/**
 * Order statuses used by the client purchases page. These differ from the
 * `OfferStatus` lifecycle (active/pending/closed/completed) used by offers.
 */
export const ORDER_STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bgColor: string }
> = {
  ORDER_CREATED: { label: "Created", color: "text-blue-600", bgColor: "bg-blue-100" },
  FUNDS_RESERVED: { label: "Funds Reserved", color: "text-yellow-600", bgColor: "bg-yellow-100" },
  ESCROW_CREATING: { label: "Creating Escrow", color: "text-orange-600", bgColor: "bg-orange-100" },
  ESCROW_FUNDING: { label: "Funding Escrow", color: "text-orange-600", bgColor: "bg-orange-100" },
  IN_PROGRESS: { label: "In Progress", color: "text-primary", bgColor: "bg-primary/10" },
  DELIVERED: { label: "Delivered", color: "text-warning", bgColor: "bg-warning/10" },
  COMPLETED: { label: "Completed", color: "text-success", bgColor: "bg-success/10" },
  RELEASED: { label: "Released", color: "text-success", bgColor: "bg-success/10" },
  REFUNDED: { label: "Refunded", color: "text-warning", bgColor: "bg-warning/10" },
  REVISION_REQUESTED: { label: "Changes Requested", color: "text-warning", bgColor: "bg-warning/10" },
  CANCELLED: { label: "Cancelled", color: "text-text-secondary", bgColor: "bg-gray-100" },
  EXPIRED: { label: "Expired", color: "text-text-secondary", bgColor: "bg-gray-100" },
  CLOSED: { label: "Closed", color: "text-text-secondary", bgColor: "bg-gray-100" },
  DISPUTED: { label: "Disputed", color: "text-error", bgColor: "bg-error/10" },
};

export function getOrderStatusConfig(status: string) {
  return (
    ORDER_STATUS_CONFIG[status] ?? {
      label: status,
      color: "text-text-secondary",
      bgColor: "bg-gray-100",
    }
  );
}

export const FILTER_STATUSES: FilterStatus[] = ["all", "active", "pending", "closed"];

export function formatFilterLabel(status: FilterStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function countByStatus(offers: ClientOffer[], status: FilterStatus): number {
  if (status === "all") return offers.length;
  return offers.filter((o) => o.status === status).length;
}
