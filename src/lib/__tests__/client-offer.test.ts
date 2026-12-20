import { describe, expect, it } from "vitest";
import type { Offer } from "@/lib/api/offers";
import {
  mapApiOfferToClientOffer,
  mapApiOfferToDetail,
  OFFER_CATEGORY_LABELS,
  getOrderStatusConfig,
  ORDER_STATUS_CONFIG,
} from "@/lib/client-offer";
import type { ClientOffer } from "@/types/client-offer.types";

function apiOffer(overrides: Partial<Offer> = {}): Offer {
  return {
    id: "off_1",
    userId: "usr_1",
    title: "Landing page",
    description: "Build a landing page",
    category: "WEB_DEVELOPMENT",
    budget: "2500.00",
    deadline: "2026-02-15T00:00:00.000Z",
    status: "ACTIVE",
    applicantsCount: 3,
    attachments: [],
    createdAt: "2026-01-05T00:00:00.000Z",
    updatedAt: "2026-01-05T00:00:00.000Z",
    ...overrides,
  };
}

describe("mapApiOfferToClientOffer", () => {
  it("maps the backend Offer into a ClientOffer", () => {
    const clientOffer = mapApiOfferToClientOffer(apiOffer());

    expect(clientOffer).toEqual<ClientOffer>({
      id: "off_1",
      title: "Landing page",
      category: "Web Development",
      budget: 2500,
      deadline: "2026-02-15",
      status: "active",
      applicants: 3,
      createdAt: "2026-01-05",
    });
  });

  it("falls back to the raw category when it is not in the label map", () => {
    const clientOffer = mapApiOfferToClientOffer(
      apiOffer({ category: "OTHER" })
    );
    expect(clientOffer.category).toBe("Other");
  });
});

describe("mapApiOfferToDetail", () => {
  it("maps the backend Offer into a ClientOfferDetail with api attachments", () => {
    const attachments = [
      { id: "att_1", offerId: "off_1", filename: "brief.pdf", mimeType: "application/pdf", size: 1024, url: "/files/brief.pdf", createdAt: "2026-01-05T00:00:00.000Z" },
    ];
    const detail = mapApiOfferToDetail(apiOffer({ attachments }));

    expect(detail.category).toBe("Web Development");
    expect(detail.budget).toBe(2500);
    expect(detail.status).toBe("active");
    expect(detail.apiAttachments).toHaveLength(1);
    expect(detail.applicants).toEqual([]);
  });
});

describe("OFFER_CATEGORY_LABELS", () => {
  it("covers every backend category", () => {
    expect(OFFER_CATEGORY_LABELS.WEB_DEVELOPMENT).toBe("Web Development");
    expect(OFFER_CATEGORY_LABELS.OTHER).toBe("Other");
  });
});

describe("getOrderStatusConfig", () => {
  it("returns the config for a known order status", () => {
    expect(getOrderStatusConfig("IN_PROGRESS")).toEqual({
      label: "In Progress",
      color: "text-primary",
      bgColor: "bg-primary/10",
    });
  });

  it("falls back gracefully for an unknown status", () => {
    expect(getOrderStatusConfig("UNKNOWN")).toEqual({
      label: "UNKNOWN",
      color: "text-text-secondary",
      bgColor: "bg-gray-100",
    });
  });

  it("ORDER_STATUS_CONFIG contains the order lifecycle statuses", () => {
    expect(ORDER_STATUS_CONFIG.ORDER_CREATED.label).toBe("Created");
    expect(ORDER_STATUS_CONFIG.ESCROW_FUNDING.label).toBe("Funding Escrow");
    expect(ORDER_STATUS_CONFIG.DISPUTED.label).toBe("Disputed");
  });
});
