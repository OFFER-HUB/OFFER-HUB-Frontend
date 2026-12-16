import { describe, expect, it } from "vitest";
import {
  DISPUTE_DESCRIPTION_MIN_LENGTH,
  getDisputeTabLabel,
  toEvidenceUploadItems,
  validateDisputeForm,
} from "@/lib/disputes/helpers";
import type { Dispute } from "@/types/dispute.types";

function dispute(overrides: Partial<Dispute> = {}): Dispute {
  return {
    id: "dsp_1",
    offerId: "off_1",
    offerTitle: "Landing page",
    reason: "quality_issues",
    description: "The delivered work does not match the agreed scope.",
    status: "open",
    evidence: [],
    events: [],
    comments: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    ...overrides,
  };
}

describe("getDisputeTabLabel", () => {
  it("labels the 'all' tab and reuses the shared status labels", () => {
    expect(getDisputeTabLabel("all")).toBe("All");
    expect(getDisputeTabLabel("open")).toBe("Open");
    expect(getDisputeTabLabel("under_review")).toBe("Under Review");
    expect(getDisputeTabLabel("resolved")).toBe("Resolved");
    expect(getDisputeTabLabel("closed")).toBe("Closed");
  });
});

describe("validateDisputeForm", () => {
  it("requires an order, a reason and a description", () => {
    expect(validateDisputeForm({ orderId: "", reason: "", description: "" })).toEqual({
      order: "Please select an order",
      reason: "Please select a reason",
      description: "Please provide a description",
    });
  });

  it("rejects a short description even when everything else is filled in", () => {
    const description = "x".repeat(DISPUTE_DESCRIPTION_MIN_LENGTH - 1);
    expect(
      validateDisputeForm({ orderId: "ord_1", reason: "other", description })
    ).toEqual({
      description: `Description must be at least ${DISPUTE_DESCRIPTION_MIN_LENGTH} characters`,
    });
  });

  it("accepts a form that meets the minimum length", () => {
    const description = "x".repeat(DISPUTE_DESCRIPTION_MIN_LENGTH);
    expect(
      validateDisputeForm({ orderId: "ord_1", reason: "other", description })
    ).toEqual({});
  });
});

describe("toEvidenceUploadItems", () => {
  it("marks stored evidence as uploaded so EvidenceList can render it", () => {
    const items = toEvidenceUploadItems(
      dispute({
        evidence: [
          {
            id: "ev_1",
            name: "brief.pdf",
            type: "application/pdf",
            size: 2048,
            uploadedAt: "2026-01-01T10:00:00.000Z",
            description: "Original brief",
            url: "https://cdn.example.com/brief.pdf",
          },
        ],
      })
    );

    expect(items).toEqual([
      {
        localId: "ev_1",
        evidence: {
          id: "ev_1",
          name: "brief.pdf",
          type: "application/pdf",
          size: 2048,
          uploadedAt: "2026-01-01T10:00:00.000Z",
          description: "Original brief",
          url: "https://cdn.example.com/brief.pdf",
        },
        name: "brief.pdf",
        type: "application/pdf",
        size: 2048,
        description: "Original brief",
        uploadedAt: "2026-01-01T10:00:00.000Z",
        previewUrl: "https://cdn.example.com/brief.pdf",
        progress: 100,
        status: "uploaded",
      },
    ]);
  });

  it("falls back to an empty description", () => {
    const [item] = toEvidenceUploadItems(
      dispute({
        evidence: [
          {
            id: "ev_1",
            name: "brief.pdf",
            type: "application/pdf",
            size: 2048,
            uploadedAt: "2026-01-01T10:00:00.000Z",
          },
        ],
      })
    );

    expect(item.description).toBe("");
  });
});
