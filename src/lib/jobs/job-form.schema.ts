import { z } from "zod";
import { JOB_FORM_ERROR as ERROR, JOB_LIMITS as LIMITS } from "@/constants/job-form-copy";
import { SERVICE_CATEGORIES } from "@/constants/service-categories";
import type { OfferCategory } from "@/lib/api/offers";
import { dayFromNow } from "@/lib/calendar-day";
import { MIN_ORDER_AMOUNT } from "@/lib/fees";

const CATEGORY_VALUES = SERVICE_CATEGORIES.map(({ value }) => value) as [OfferCategory, ...OfferCategory[]];

const line = (message: string) =>
  z.object({ text: z.string().trim().min(LIMITS.line.min, message).max(LIMITS.line.max, message) });

/** The deliverables of a job or a service. */
export const deliverablesSchema = z
  .array(line(ERROR.deliverable))
  .min(1, ERROR.noDeliverables)
  .max(LIMITS.listItems);

/** What the client checks before paying. The same text twice is one criterion. */
export const criteriaSchema = z
  .array(line(ERROR.criterion))
  .min(1, ERROR.noCriteria)
  .max(LIMITS.listItems)
  .superRefine((criteria, ctx) => {
    const seen = new Set<string>();
    criteria.forEach(({ text }, index) => {
      const key = text.trim().toLowerCase();
      if (key && seen.has(key)) ctx.addIssue({ code: "custom", message: ERROR.repeated, path: [index, "text"] });
      seen.add(key);
    });
  });

export const revisionsSchema = z.number().int().min(0).max(LIMITS.revisions.max);

/**
 * The same rules as the API's `CreateOfferDto`.
 *
 * @param savedDeadline the day an edited job already has, which can stay even if it is past
 */
export function createJobFormSchema(savedDeadline?: string) {
  return z.object({
    title: z.string().trim().min(LIMITS.title.min, ERROR.title).max(LIMITS.title.max, ERROR.titleLong),
    category: z.string().pipe(z.enum(CATEGORY_VALUES, ERROR.category)),
    description: z
      .string()
      .trim()
      .min(LIMITS.description.min, ERROR.description)
      .max(LIMITS.description.max, ERROR.descriptionLong),
    deliverables: deliverablesSchema,
    acceptanceCriteria: criteriaSchema,
    budget: z
      .string()
      .trim()
      .superRefine((budget, ctx) => {
        const hasTooManyDecimals = /^\d+\.\d{3,}$/.test(budget);
        if (hasTooManyDecimals) ctx.addIssue({ code: "custom", message: ERROR.decimals });
        else if (!/^\d+(\.\d{1,2})?$/.test(budget) || Number(budget) < MIN_ORDER_AMOUNT) {
          ctx.addIssue({ code: "custom", message: ERROR.budget });
        }
      }),
    /** A day, "2026-12-15". The API wants at least 24 hours, so the first one is tomorrow. */
    deadline: z
      .string()
      .refine((day) => day !== "" && (day === savedDeadline || day >= dayFromNow(1)), ERROR.deadline),
    revisionsIncluded: revisionsSchema,
  });
}

/** What the inputs hold: the category is empty until one is chosen. */
export type JobFormValues = z.input<ReturnType<typeof createJobFormSchema>>;
export type JobFormOutput = z.output<ReturnType<typeof createJobFormSchema>>;

/** Days to review a delivery. The API works it out the same way from the order amount. */
export function reviewDaysFor(budget: string | number): 5 | 7 {
  return Number(budget) > 500 ? 7 : 5;
}
