import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { JOB_FORM_ERROR as ERROR } from "@/constants/job-form-copy";
import type { Offer } from "@/lib/api/offers";
import { dayFromNow } from "@/lib/calendar-day";
import { toCreatePayload, toFormValues, toUpdatePayload } from "@/lib/jobs/job-form-mapping";
import { createJobFormSchema, type JobFormOutput } from "@/lib/jobs/job-form.schema";
import { reviewDaysFor } from "@/lib/scope/scope.schema";

const line = (length: number): { text: string } => ({ text: "x".repeat(length) });
const many = (count: number): { text: string }[] => Array.from({ length: count }, (_, i) => ({ text: `Item ${i}` }));

const valid = (): JobFormOutput => ({
  title: "Logo and brand kit",
  category: "DESIGN",
  description: "d".repeat(60),
  deliverables: [{ text: "Primary logo" }],
  acceptanceCriteria: [{ text: "Logo in SVG, PNG and PDF" }],
  budget: "300",
  deadline: dayFromNow(10),
  revisionsIncluded: 2,
  payInMilestones: false,
  milestones: [],
});

/** The messages of the schema for a valid job with these changes. */
function problems(changes: Record<string, unknown>, savedDeadline?: string): string[] {
  const result = createJobFormSchema(savedDeadline).safeParse({ ...valid(), ...changes });
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 1, 15, 0));
});
afterEach(() => vi.useRealTimers());

describe("job form rules", () => {
  it.each<[string, Record<string, unknown>, string]>([
    ["title of 9", { title: "x".repeat(9) }, ERROR.title],
    ["title of spaces", { title: " ".repeat(20) }, ERROR.title],
    ["title of 121", { title: "x".repeat(121) }, ERROR.titleLong],
    ["no category", { category: "" }, ERROR.category],
    ["description of 49", { description: "x".repeat(49) }, ERROR.description],
    ["no deliverables", { deliverables: [] }, ERROR.noDeliverables],
    ["deliverable of 2", { deliverables: [line(2)] }, ERROR.deliverable],
    ["no criteria", { acceptanceCriteria: [] }, ERROR.noCriteria],
    ["criterion of 2", { acceptanceCriteria: [line(2)] }, ERROR.criterion],
    ["criterion of 201", { acceptanceCriteria: [line(201)] }, ERROR.criterion],
    ["the same criterion twice", { acceptanceCriteria: [{ text: "On mobile" }, { text: " on mobile " }] }, ERROR.repeated],
    ["no budget", { budget: "" }, ERROR.budget],
    ["budget under the minimum", { budget: "10.55" }, ERROR.budget],
    ["budget that is not a number", { budget: "1e5" }, ERROR.budget],
    ["three decimals", { budget: "300.123" }, ERROR.decimals],
    ["no deadline", { deadline: "" }, ERROR.deadline],
    ["deadline today", { deadline: "2026-12-01" }, ERROR.deadline],
  ])("refuses a %s", (_name, changes, message) => {
    expect(problems(changes)).toEqual([message]);
  });

  it.each<[string, Record<string, unknown>]>([
    ["title of 10", { title: "x".repeat(10) }],
    ["description of 50", { description: "x".repeat(50) }],
    ["criteria of 3 and 200", { acceptanceCriteria: [line(3), line(200)] }],
    ["10 criteria", { acceptanceCriteria: many(10) }],
    ["budget of 10.56", { budget: "10.56" }],
    ["very large budget", { budget: "25000000" }],
    ["deadline tomorrow", { deadline: "2026-12-02" }],
    ["0 revisions", { revisionsIncluded: 0 }],
    ["5 revisions", { revisionsIncluded: 5 }],
  ])("takes a %s", (_name, changes) => expect(problems(changes)).toEqual([]));

  it("refuses 11 items and revisions outside 0 to 5", () => {
    expect(problems({ acceptanceCriteria: many(11) })).toHaveLength(1);
    expect(problems({ deliverables: many(11) })).toHaveLength(1);
    expect(problems({ revisionsIncluded: -1 })).toHaveLength(1);
    expect(problems({ revisionsIncluded: 6 })).toHaveLength(1);
  });

  it("lets an edited job keep its past deadline", () => {
    expect(problems({ deadline: "2026-11-20" }, "2026-11-20")).toEqual([]);
    expect(problems({ deadline: "2026-11-21" }, "2026-11-20")).toEqual([ERROR.deadline]);
  });

  it("gives 5 days to review, 7 over 500 USDC", () => {
    expect([reviewDaysFor(""), reviewDaysFor("500"), reviewDaysFor("500.01")]).toEqual([5, 5, 7]);
  });
});

describe("what is sent to the API", () => {
  const offer = {
    id: "off_1",
    title: "Logo and brand kit",
    category: "DESIGN",
    description: "d".repeat(60),
    budget: "300.00",
    deadline: new Date(2026, 11, 11, 23, 59, 59).toISOString(),
    deliverables: ["Primary logo"],
    acceptanceCriteria: [{ text: "Logo in SVG, PNG and PDF" }],
    revisionsIncluded: 3,
    deliveryDays: 10,
    attachments: [],
  } as unknown as Offer;

  it("sends the scope, and not the review days: the API works those out and refuses the field", () => {
    expect(toCreatePayload(valid())).toEqual({
      title: "Logo and brand kit",
      category: "DESIGN",
      description: "d".repeat(60),
      budget: "300.00",
      deliverables: ["Primary logo"],
      acceptanceCriteria: [{ text: "Logo in SVG, PNG and PDF" }],
      revisionsIncluded: 2,
      deadline: new Date(2026, 11, 11, 23, 59, 59).toISOString(),
      deliveryDays: 10,
      milestones: [],
    });
  });

  it("never asks for more than 365 days", () => {
    expect(toCreatePayload({ ...valid(), deadline: "2029-01-01" }).deliveryDays).toBe(365);
  });

  it("an edited job starts with what it has and leaves out a deadline that didn't change", () => {
    const values = toFormValues(offer);
    expect(values).toMatchObject({ deadline: "2026-12-11", revisionsIncluded: 3, deliverables: [{ text: "Primary logo" }] });
    const same = toUpdatePayload(values as JobFormOutput, offer);
    expect(same).not.toHaveProperty("deadline");
    expect(same).not.toHaveProperty("deliveryDays");
    const later = toUpdatePayload({ ...values, deadline: "2026-12-21" } as JobFormOutput, offer);
    expect(later.deliveryDays).toBe(20);
  });

  it("a job from before scopes existed gets one empty line in each list", () => {
    const old = { ...offer, deliverables: [], acceptanceCriteria: null, revisionsIncluded: null } as Offer;
    expect(toFormValues(old)).toMatchObject({
      deliverables: [{ text: "" }],
      acceptanceCriteria: [{ text: "" }],
      revisionsIncluded: 2,
    });
  });
});
