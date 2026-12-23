/**
 * `fields` has the API's message for each field it refused, by path ("acceptanceCriteria.0.text").
 * `code` is the API's error code, for refusals that are about a section rather than one field.
 */
export type FormApiError = Error & { status?: number; code?: string; fields?: Record<string, string> };

export async function toFormApiError(response: Response, fallback: string): Promise<FormApiError> {
  const answer = await response.json().catch(() => null);
  const error: FormApiError = new Error(answer?.error?.message || fallback);
  error.status = response.status;
  error.code = answer?.error?.code;
  error.fields = answer?.error?.details?.fields;
  return error;
}
