import { describe, expect, it } from "vitest";
import { toCreatePayload, toFormValues } from "@/lib/jobs/job-form-mapping";
import { createJobFormSchema, type JobFormOutput } from "@/lib/jobs/job-form.schema";
import { MILESTONE_ERROR as ERROR, milestoneProgress, toMilestonesPayload, type MilestoneRow } from "@/lib/scope/milestones";
import { toServiceFormValues, toServicePayload } from "@/lib/services/service-form-mapping";
import { serviceFormSchema } from "@/lib/services/service-form.schema";
import type { Offer } from "@/lib/api/offers";
import type { Service } from "@/types/service.types";

const CRITERIA = [{ text: "Wireframes for 5 screens" }, { text: "Final designs in Figma" }, { text: "Handoff notes" }];

const rows = (): MilestoneRow[] => [
  { title: "Wireframes", amount: "300", criteriaIndexes: [0], dueInDays: "7" },
  { title: "Final designs", amount: "900.00", criteriaIndexes: [2, 1], dueInDays: "21" },
];

const service = (changes: Record<string, unknown> = {}) => ({
  title: "Product design for a mobile app",
  category: "DESIGN",
  description: "Wireframes, then the final designs in Figma, with notes for the developers.",
  deliverables: [{ text: "Figma file" }],
  acceptanceCriteria: CRITERIA,
  formats: [],
  deliveryDays: "21",
  revisionsIncluded: 2,
  price: "1200",
  payInMilestones: true,
  milestones: rows(),
  ...changes,
});

function messages(changes: Record<string, unknown>): string[] {
  const result = serviceFormSchema.safeParse(service(changes));
  return result.success ? [] : result.error.issues.map(({ message }) => message);
}

const at = (index: number, change: Partial<MilestoneRow>): MilestoneRow[] =>
  rows().map((row, i) => (i === index ? { ...row, ...change } : row));

describe("milestone rules, the same as the API's", () => {
  it("takes a plan whose amounts add up and that covers every criterion once", () => {
    expect(messages({})).toEqual([]);
  });

  it("is ignored when switched off, or under 500.00", () => {
    expect(messages({ payInMilestones: false, milestones: [rows()[0]] })).toEqual([]);
    expect(messages({ price: "499.99", milestones: [rows()[0]] })).toEqual([]);
  });

  it.each<[string, Record<string, unknown>, string]>([
    ["amounts that don't add up", { milestones: at(1, { amount: "800" }) }, ERROR.mismatch("1100.00", "1200.00")],
    ["one milestone", { milestones: [{ ...rows()[0], amount: "1200", criteriaIndexes: [0, 1, 2] }] }, ERROR.count],
    ["a criterion in no milestone", { milestones: at(1, { criteriaIndexes: [1] }) }, ERROR.unassigned],
    ["a milestone without criteria", { milestones: at(0, { criteriaIndexes: [] }) }, ERROR.noCriteria(1)],
    ["due days that don't grow", { milestones: at(1, { dueInDays: "7" }) }, ERROR.dueOrder],
    ["a title of 2", { milestones: at(0, { title: "ab" }) }, ERROR.title],
  ])("refuses %s", (_name, changes, message) => expect(messages(changes)).toContain(message));

  it("refuses a milestone under 10.56, on its amount", () => {
    const result = serviceFormSchema.safeParse(
      service({ milestones: [...at(1, { amount: "1189.45" }).slice(1), { ...rows()[0], amount: "10.55", dueInDays: "30" }] })
    );
    const issue = result.success ? undefined : result.error.issues.find(({ message }) => message === ERROR.amount);
    expect(issue?.path).toEqual(["milestones", 1, "amount"]);
  });

  it("counts what is assigned while the plan is written", () => {
    expect(milestoneProgress(at(1, { amount: "", criteriaIndexes: [1] }), "1200", 3)).toEqual({
      assignedCents: 30000,
      totalCents: 120000,
      unassigned: [2],
    });
  });
});

describe("what is sent to the API", () => {
  it("sends the plan with refs, two-decimal amounts, sorted criteria and days as numbers", () => {
    expect(toServicePayload(serviceFormSchema.parse(service())).milestones).toEqual([
      { ref: "m1", title: "Wireframes", amount: "300.00", criteriaIndexes: [0], dueInDays: 7 },
      { ref: "m2", title: "Final designs", amount: "900.00", criteriaIndexes: [1, 2], dueInDays: 21 },
    ]);
  });

  it("sends an empty list, which removes the plan, when it is off or the total is under 500.00", () => {
    expect(toMilestonesPayload({ payInMilestones: false, milestones: rows() }, "1200")).toEqual([]);
    expect(toMilestonesPayload({ payInMilestones: true, milestones: rows() }, "450")).toEqual([]);
  });

  it("a job sends the same plan against its budget", () => {
    const job: JobFormOutput = {
      ...(service() as unknown as JobFormOutput),
      budget: "1200",
      deadline: "2099-01-01",
    };
    expect(createJobFormSchema().safeParse(job).success).toBe(true);
    expect(toCreatePayload(job).milestones.map(({ amount }) => amount)).toEqual(["300.00", "900.00"]);
  });

  it("an edited job or service gets its plan back, switched on", () => {
    const plan = toMilestonesPayload({ payInMilestones: true, milestones: rows() }, "1200");
    const offer = { title: "", description: "", category: "DESIGN", budget: "1200.00", deadline: "2099-01-01T23:59:59Z", milestones: plan } as unknown as Offer;
    expect(toFormValues(offer)).toMatchObject({
      payInMilestones: true,
      milestones: [
        { title: "Wireframes", amount: "300.00", criteriaIndexes: [0], dueInDays: "7" },
        { title: "Final designs", amount: "900.00", criteriaIndexes: [1, 2], dueInDays: "21" },
      ],
    });
    expect(toServiceFormValues({ milestones: null } as unknown as Service)).toMatchObject({ payInMilestones: false, milestones: [] });
  });
});
