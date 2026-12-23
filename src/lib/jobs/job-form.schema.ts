import { z } from "zod";
import { JOB_FORM_ERROR as ERROR } from "@/constants/job-form-copy";
import { dayFromNow } from "@/lib/calendar-day";
import { checkMilestones, milestoneFields } from "@/lib/scope/milestones";
import { amountSchema, scopeFields } from "@/lib/scope/scope.schema";

/**
 * The same rules as the API's `CreateOfferDto`.
 *
 * @param savedDeadline the day an edited job already has, which can stay even if it is past
 */
export function createJobFormSchema(savedDeadline?: string) {
  return z
    .object({
    ...scopeFields,
    ...milestoneFields,
    budget: amountSchema(ERROR.budget),
    /** A day, "2026-12-15". The API wants at least 24 hours, so the first one is tomorrow. */
    deadline: z
      .string()
      .refine((day) => day !== "" && (day === savedDeadline || day >= dayFromNow(1)), ERROR.deadline),
    })
    .superRefine((values, ctx) => checkMilestones(values, values.budget, ctx));
}

/** What the inputs hold: the category is empty until one is chosen. */
export type JobFormValues = z.input<ReturnType<typeof createJobFormSchema>>;
export type JobFormOutput = z.output<ReturnType<typeof createJobFormSchema>>;
