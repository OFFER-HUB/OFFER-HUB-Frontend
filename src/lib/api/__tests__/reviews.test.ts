import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOrderReview, submitOrderReview, submitReviewResponse } from "@/lib/api/reviews";
import type { ApiReview } from "@/types/review.types";

const FROM_CLIENT: ApiReview = {
  id: "rev_1",
  orderId: "ord_1",
  reviewerId: "usr_laura",
  revieweeId: "usr_mateo",
  direction: "CLIENT_TO_FREELANCER",
  rating: 5,
  comment: "Delivered on time and well documented.",
  response: null,
  respondedAt: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  reviewer: { id: "usr_laura", username: "laura", firstName: "Laura", lastName: "Mora" },
  reviewee: { id: "usr_mateo", username: "mateo", firstName: null, lastName: null },
};
const FROM_FREELANCER: ApiReview = { ...FROM_CLIENT, id: "rev_2", direction: "FREELANCER_TO_CLIENT" };

const fetchMock = vi.fn();
const reply = (body: unknown, status = 200): void =>
  void fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const sentBody = (): unknown => JSON.parse(fetchMock.mock.calls[0][1].body);

beforeEach(() => vi.stubGlobal("fetch", fetchMock.mockReset()));
afterEach(() => vi.unstubAllGlobals());

describe("getOrderReview", () => {
  it("is null when nobody has reviewed, so the client can still leave one", async () => {
    reply({ data: { mine: null, theirs: null, revealsAt: null } });
    expect(await getOrderReview("tok", "ord_1")).toBeNull();
  });

  it.each([
    ["the client reads their own", { mine: FROM_CLIENT, theirs: null }],
    ["the freelancer reads the client's", { mine: FROM_FREELANCER, theirs: FROM_CLIENT }],
  ])("%s", async (_name, reviews) => {
    reply({ data: { ...reviews, revealsAt: null } });
    expect(await getOrderReview("tok", "ord_1")).toMatchObject({
      id: "rev_1",
      createdAt: "2026-12-01T10:00:00.000Z",
      reviewerName: "Laura Mora",
      revieweeName: "mateo",
      response: null,
    });
  });

  it("the freelancer's own review is not taken for the client's", async () => {
    reply({ data: { mine: FROM_FREELANCER, theirs: null, revealsAt: "2026-12-08T10:00:00.000Z" } });
    expect(await getOrderReview("tok", "ord_1")).toBeNull();
  });

  it("gives the answer its text and date", async () => {
    const answered = { ...FROM_CLIENT, response: "Thank you, Laura!", respondedAt: "2026-12-03T10:00:00.000Z" };
    reply({ data: { mine: answered, theirs: null, revealsAt: null } });
    expect((await getOrderReview("tok", "ord_1"))?.response).toEqual({
      content: "Thank you, Laura!",
      createdAt: "2026-12-03T10:00:00.000Z",
    });
  });
});

describe("writing reviews", () => {
  it("sends only the fields the API accepts", async () => {
    reply({ data: { ...FROM_CLIENT, revealsAt: null } }, 201);
    const payload = { orderId: "ord_1", rating: 5, comment: FROM_CLIENT.comment, revieweeId: "usr_mateo" };
    expect((await submitOrderReview("tok", payload)).reviewerName).toBe("Laura Mora");
    expect(sentBody()).toEqual(payload);
  });

  it("sends the answer as `response`", async () => {
    reply({ data: { ...FROM_CLIENT, response: "Thank you, Laura!", respondedAt: "2026-12-03T10:00:00.000Z" } }, 201);
    expect(await submitReviewResponse("tok", "rev_1", "Thank you, Laura!")).toEqual({
      content: "Thank you, Laura!",
      createdAt: "2026-12-03T10:00:00.000Z",
    });
    expect(sentBody()).toEqual({ response: "Thank you, Laura!" });
  });

  it("shows the reason the API gives", async () => {
    reply({ error: { code: "REVIEW_WINDOW_CLOSED", message: "Reviews close 14 days after the order is completed" } }, 409);
    await expect(submitReviewResponse("tok", "rev_1", "Thank you, Laura!")).rejects.toThrow("Reviews close 14 days");
  });
});
