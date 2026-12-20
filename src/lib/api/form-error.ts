/** `fields` has the API's message for each field it refused, by path ("acceptanceCriteria.0.text"). */
export type FormApiError = Error & { status?: number; fields?: Record<string, string> };

export async function toFormApiError(response: Response, fallback: string): Promise<FormApiError> {
  const answer = await response.json().catch(() => null);
  const error: FormApiError = new Error(answer?.error?.message || fallback);
  error.status = response.status;
  error.fields = answer?.error?.details?.fields;
  return error;
}
