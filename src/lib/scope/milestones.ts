import { z } from "zod";
import { MIN_ORDER_AMOUNT } from "@/lib/fees";
import type { ScopeMilestone } from "@/types/scope-milestone.types";

/**
 * Orders paid in milestones (OFFER-HUB-API#500): the same limits and messages
 * as the API's `validateScopeMilestones`, so the form refuses what it would.
 */
export const MILESTONE_LIMITS = {
  minTotal: 500,
  count: { min: 2, max: 5 },
  title: { min: 3, max: 100 },
  dueInDays: { min: 1, max: 365 },
} as const;

export const MILESTONE_ERROR = {
  title: `Each milestone needs a title of ${MILESTONE_LIMITS.title.min} to ${MILESTONE_LIMITS.title.max} characters.`,
  amount: `Each milestone must be at least ${MIN_ORDER_AMOUNT} USDC, so its payment can be cashed out on its own`,
  dueInDays: `Use a number of days from ${MILESTONE_LIMITS.dueInDays.min} to ${MILESTONE_LIMITS.dueInDays.max}.`,
  dueOrder: "Each milestone must be due after the one before it",
  count: `An order paid in milestones has between ${MILESTONE_LIMITS.count.min} and ${MILESTONE_LIMITS.count.max} of them`,
  noCriteria: (position: number) => `Milestone ${position} has no acceptance criteria`,
  unassigned: "Every acceptance criterion must belong to exactly one milestone",
  mismatch: (sum: string, total: string) => `Milestone amounts add up to ${sum}, not ${total}`,
} as const;

/** The API codes that are about the milestones, so the form shows them on that section. */
export const MILESTONE_ERROR_CODES: ReadonlySet<string> = new Set([
  "MILESTONES_REQUIRE_MIN_TOTAL",
  "MILESTONE_COUNT_INVALID",
  "MILESTONE_AMOUNT_MISMATCH",
  "MILESTONE_BELOW_MINIMUM",
  "CRITERIA_UNASSIGNED",
]);


/** A milestone row as the inputs hold it. */
export interface MilestoneRow {
  title: string;
  amount: string;
  criteriaIndexes: number[];
  /** As it is typed, "7". */
  dueInDays: string;
}

export const milestoneRow = z.object({
  title: z.string().trim(),
  amount: z.string().trim(),
  criteriaIndexes: z.array(z.number().int().min(0)),
  dueInDays: z.string().trim(),
});

/** The fields both forms add: off by default, and only offered from 500.00. */
export const milestoneFields = {
  payInMilestones: z.boolean(),
  milestones: z.array(milestoneRow),
};

export const emptyMilestoneRow = (): MilestoneRow => ({ title: "", amount: "", criteriaIndexes: [], dueInDays: "" });

/** Whole cents, so sums are exact. NaN for something that is not an amount. */
export function toCents(amount: string): number {
  return /^\d+(\.\d{1,2})?$/.test(amount.trim()) ? Math.round(Number(amount) * 100) : Number.NaN;
}

export const fromCents = (cents: number): string => (cents / 100).toFixed(2);

/** Milestones can be offered: the total is an amount of 500.00 or more. */
export function canPayInMilestones(total: string): boolean {
  const cents = toCents(total);
  return Number.isFinite(cents) && cents >= MILESTONE_LIMITS.minTotal * 100;
}

/** The plan is used: switched on, for a total that allows it. */
export const usesMilestones = (values: { payInMilestones: boolean }, total: string): boolean =>
  values.payInMilestones && canPayInMilestones(total);

const isDays = (days: string): boolean =>
  /^\d+$/.test(days) && Number(days) >= MILESTONE_LIMITS.dueInDays.min && Number(days) <= MILESTONE_LIMITS.dueInDays.max;

/** How the plan stands while it is written: what is left to assign. */
export interface MilestoneProgress {
  assignedCents: number;
  totalCents: number;
  /** Positions of the criteria that are in no milestone. */
  unassigned: number[];
}

export function milestoneProgress(rows: MilestoneRow[], total: string, criteriaCount: number): MilestoneProgress {
  const assignedCents = rows.reduce((sum, row) => sum + (toCents(row.amount) || 0), 0);
  const used = new Set(rows.flatMap((row) => row.criteriaIndexes));
  const unassigned = Array.from({ length: criteriaCount }, (_, index) => index).filter((index) => !used.has(index));
  return { assignedCents, totalCents: toCents(total) || 0, unassigned };
}

/**
 * The API's rules, as form errors: on the row field they are about, or on
 * `milestones` for the plan as a whole. Runs only while the plan is used.
 */
export function checkMilestones(
  values: { payInMilestones: boolean; milestones: MilestoneRow[]; acceptanceCriteria: { text: string }[] },
  total: string,
  ctx: z.RefinementCtx
): void {
  if (!usesMilestones(values, total)) return;
  const rows = values.milestones;
  const issue = (message: string, path: (string | number)[]): void => ctx.addIssue({ code: "custom", message, path });

  if (rows.length < MILESTONE_LIMITS.count.min || rows.length > MILESTONE_LIMITS.count.max) {
    issue(MILESTONE_ERROR.count, ["milestones"]);
  }
  const criteriaCount = values.acceptanceCriteria.length;
  const owners = new Map<number, number>();
  let lastDays = 0;
  rows.forEach((row, index) => {
    const at = (field: keyof MilestoneRow): (string | number)[] => ["milestones", index, field];
    const titleLength = row.title.trim().length;
    if (titleLength < MILESTONE_LIMITS.title.min || titleLength > MILESTONE_LIMITS.title.max) issue(MILESTONE_ERROR.title, at("title"));
    const cents = toCents(row.amount);
    if (!Number.isFinite(cents) || cents < Math.round(MIN_ORDER_AMOUNT * 100)) issue(MILESTONE_ERROR.amount, at("amount"));
    if (!isDays(row.dueInDays)) issue(MILESTONE_ERROR.dueInDays, at("dueInDays"));
    else if (Number(row.dueInDays) <= lastDays) issue(MILESTONE_ERROR.dueOrder, at("dueInDays"));
    if (isDays(row.dueInDays)) lastDays = Math.max(lastDays, Number(row.dueInDays));
    const own = row.criteriaIndexes.filter((criterion) => criterion < criteriaCount);
    if (own.length === 0) issue(MILESTONE_ERROR.noCriteria(index + 1), at("criteriaIndexes"));
    own.forEach((criterion) => owners.set(criterion, (owners.get(criterion) ?? 0) + 1));
  });

  const { assignedCents, totalCents } = milestoneProgress(rows, total, criteriaCount);
  const amountsAreValid = rows.every((row) => Number.isFinite(toCents(row.amount)));
  if (amountsAreValid && assignedCents !== totalCents) {
    issue(MILESTONE_ERROR.mismatch(fromCents(assignedCents), fromCents(totalCents)), ["milestones"]);
  }
  const everyOnce = Array.from({ length: criteriaCount }, (_, index) => owners.get(index) === 1).every(Boolean);
  if (!everyOnce) issue(MILESTONE_ERROR.unassigned, ["milestones"]);
}

/** What `POST/PATCH /offers` and `/services` take. An empty list removes the plan. */
export function toMilestonesPayload(
  values: { payInMilestones: boolean; milestones: MilestoneRow[] },
  total: string
): ScopeMilestone[] {
  if (!usesMilestones(values, total)) return [];
  return values.milestones.map((row, index) => ({
    ref: `m${index + 1}`,
    title: row.title.trim(),
    amount: fromCents(toCents(row.amount)),
    criteriaIndexes: [...row.criteriaIndexes].sort((a, b) => a - b),
    dueInDays: Number(row.dueInDays),
  }));
}

/** The rows of a saved plan, or none. */
export function toMilestoneRows(milestones: ScopeMilestone[] | null | undefined): MilestoneRow[] {
  return (milestones ?? []).map((m) => ({
    title: m.title,
    amount: m.amount,
    criteriaIndexes: m.criteriaIndexes,
    dueInDays: String(m.dueInDays),
  }));
}
