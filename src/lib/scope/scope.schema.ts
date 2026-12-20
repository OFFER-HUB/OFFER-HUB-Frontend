import { z } from "zod";
import { SCOPE_ERROR as ERROR, SCOPE_LIMITS as LIMITS } from "@/constants/scope-form-copy";
import { SERVICE_CATEGORIES } from "@/constants/service-categories";
import { MIN_ORDER_AMOUNT } from "@/lib/fees";
import type { ServiceCategory } from "@/types/service.types";

const CATEGORY_VALUES = SERVICE_CATEGORIES.map(({ value }) => value) as [ServiceCategory, ...ServiceCategory[]];

const line = (message: string) =>
  z.object({ text: z.string().trim().min(LIMITS.line.min, message).max(LIMITS.line.max, message) });

/** The fields a job and a service share, with the same rules as the API. */
export const scopeFields = {
  title: z.string().trim().min(LIMITS.title.min, ERROR.title).max(LIMITS.title.max, ERROR.titleLong),
  category: z.string().pipe(z.enum(CATEGORY_VALUES, ERROR.category)),
  description: z
    .string()
    .trim()
    .min(LIMITS.description.min, ERROR.description)
    .max(LIMITS.description.max, ERROR.descriptionLong),
  deliverables: z.array(line(ERROR.deliverable)).min(1, ERROR.noDeliverables).max(LIMITS.listItems),
  /** What the client checks before paying. The same text twice is one criterion. */
  acceptanceCriteria: z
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
    }),
  revisionsIncluded: z.number().int().min(0).max(LIMITS.revisions.max),
};

/** An amount in USDC as it is typed, "300" or "300.00". */
export const amountSchema = (tooLow: string) =>
  z
    .string()
    .trim()
    .superRefine((amount, ctx) => {
      const hasTooManyDecimals = /^\d+\.\d{3,}$/.test(amount);
      if (hasTooManyDecimals) ctx.addIssue({ code: "custom", message: ERROR.decimals });
      else if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) < MIN_ORDER_AMOUNT) {
        ctx.addIssue({ code: "custom", message: tooLow });
      }
    });

/** Days to review a delivery. The API works it out the same way from the order amount. */
export function reviewDaysFor(amount: string | number): 5 | 7 {
  return Number(amount) > 500 ? 7 : 5;
}

/** The rows of a list. An empty list gets one empty row to fill in. */
export const toRows = (texts: string[]): { text: string }[] =>
  (texts.length > 0 ? texts : [""]).map((text) => ({ text }));
