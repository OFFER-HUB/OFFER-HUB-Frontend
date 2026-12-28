import { describe, expect, it } from "vitest";
import { compareProposals } from "@/lib/proposals/compare";
import { proposalFacts } from "@/lib/proposals/format";
import type { Application } from "@/types/application.types";

const proposal = (id: string, changes: Partial<Application> = {}, freelancer: Partial<NonNullable<Application["freelancer"]>> = {}): Application => ({
  id,
  offerId: "ofr_1",
  freelancerId: `usr_${id}`,
  coverLetter: "",
  status: "PENDING",
  createdAt: `2026-12-0${id.slice(-1)}T10:00:00Z`,
  updatedAt: "",
  freelancer: { id: `usr_${id}`, firstName: id, completedOrders: 3, averageRating: 4, totalReviews: 3, onTimeRate: 100, ...freelancer },
  ...changes,
});

const A = proposal("p1", { proposedRate: "280.00", proposedDeliveryDays: 5 }, { averageRating: 4.9 });
const B = proposal("p2", { proposedRate: "200.00", proposedDeliveryDays: null, status: "SHORTLISTED" }, { averageRating: null, completedOrders: 0 });
const C = proposal("p3", { proposedDeliveryDays: 3 }, { averageRating: 4.2 });
const ids = (list: Application[]) => list.map((p) => p.id);
const by = (sort: Parameters<typeof compareProposals>[1]["sort"], filter: "all" | "shortlisted" = "all", jobDays: number | null = null) =>
  ids(compareProposals([A, B, C], { sort, filter, budget: "300.00", jobDays }));

describe("comparing proposals", () => {
  it("newest first by default", () => expect(by("newest")).toEqual(["p3", "p2", "p1"]));
  it("by price, a proposal without one costing the job budget", () => {
    expect(by("price-asc")).toEqual(["p2", "p1", "p3"]);
    expect(by("price-desc")).toEqual(["p3", "p1", "p2"]);
  });
  it("by delivery, the unknown last; the job's days fill in", () => {
    expect(by("delivery")).toEqual(["p3", "p1", "p2"]);
    expect(by("delivery", "all", 4)).toEqual(["p3", "p2", "p1"]);
  });
  it("by rating, the unrated last", () => expect(by("rating")).toEqual(["p1", "p3", "p2"]));
  it("only the shortlist", () => expect(by("newest", "shortlisted")).toEqual(["p2"]));
});

describe("what a row shows", () => {
  it("price, delivery and the track record", () => {
    expect(proposalFacts(A, "300.00")).toMatchObject({
      name: "p1",
      price: "$280.00 USDC",
      priceNote: null,
      delivery: "5 days",
      rating: "4.9 (3)",
      completed: "3",
      onTime: "100%",
      isNew: false,
    });
  });
  it("a new freelancer shows no metrics; no price means the job budget", () => {
    expect(proposalFacts({ ...B, proposedRate: undefined }, "300.00")).toMatchObject({
      price: "$300.00 USDC",
      priceNote: "Job budget",
      delivery: "—",
      rating: "—",
      completed: "—",
      onTime: "—",
      isNew: true,
    });
  });
  it("a missing freelancer is unavailable", () => {
    expect(proposalFacts({ ...A, freelancer: undefined }, "300.00")).toMatchObject({ name: "Freelancer unavailable", isUnavailable: true });
  });
});
