import type { FieldPath, FieldValues, UseFormReturn } from "react-hook-form";
import { SCOPE_COPY } from "@/constants/scope-form-copy";
import type { FormApiError } from "@/lib/api/form-error";

/** Puts what the API refused next to its field. Returns the text for the banner. */
export function showApiError<Values extends FieldValues, Output>(
  form: UseFormReturn<Values, unknown, Output>,
  cause: unknown
): string {
  const { message, fields = {} } = cause as FormApiError;
  const values = form.getValues();
  const known = Object.entries(fields).filter(([path]) => path.split(".")[0] in values);
  known.forEach(([path, text], index) =>
    form.setError(path as FieldPath<Values>, { type: "server", message: text }, { shouldFocus: index === 0 })
  );
  return known.length > 0 ? SCOPE_COPY.checkFields : message;
}
