import { z } from "zod";
import { SERVICE_FORM_ERROR as ERROR, SERVICE_LIMITS as LIMITS } from "@/constants/service-form-copy";
import { checkMilestones, milestoneFields } from "@/lib/scope/milestones";
import { amountSchema, scopeFields } from "@/lib/scope/scope.schema";

/** The same rules as the API's `CreateServiceDto`. */
export const serviceFormSchema = z
  .object({
  ...scopeFields,
  ...milestoneFields,
  formats: z
    .array(z.string().trim().min(1).max(LIMITS.formatLength, ERROR.format))
    .max(LIMITS.formats),
  price: amountSchema(ERROR.price),
  /** As it is typed, "5". */
  deliveryDays: z
    .string()
    .trim()
    .refine(
      (days) => /^\d+$/.test(days) && Number(days) >= LIMITS.deliveryDays.min && Number(days) <= LIMITS.deliveryDays.max,
      ERROR.deliveryDays
    ),
  })
  .superRefine((values, ctx) => checkMilestones(values, values.price, ctx));

/** What the inputs hold: the category is empty until one is chosen. */
export type ServiceFormValues = z.input<typeof serviceFormSchema>;
export type ServiceFormOutput = z.output<typeof serviceFormSchema>;
