import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";
import { SCOPE_COPY } from "@/constants/scope-form-copy";
import type { FormApiError } from "@/lib/api/form-error";
import { MILESTONE_ERROR_CODES } from "@/lib/scope/milestones";

/** Puts what the API refused next to its field. Returns the text for the banner. */
export function showApiError<Values extends FieldValues, Output>(
  form: UseFormReturn<Values, unknown, Output>,
  cause: unknown
): string {
  const { message, code, fields = {} } = cause as FormApiError;
  const values = form.getValues();
  // The milestone rules refuse the plan as a whole: the message goes on its section
  const byCode: [string, string][] = code && MILESTONE_ERROR_CODES.has(code) && "milestones" in values ? [["milestones", message]] : [];
  const known = [...byCode, ...Object.entries(fields)].filter(([path]) => path.split(".")[0] in values);
  known.forEach(([path, text], index) =>
    form.setError(path as FieldPath<Values>, { type: "server", message: text }, { shouldFocus: index === 0 })
  );
  return known.length > 0 ? SCOPE_COPY.checkFields : message;
}
