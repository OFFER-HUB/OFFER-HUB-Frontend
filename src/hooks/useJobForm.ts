"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type UseFormReturn } from "react-hook-form";
import { JOB_FORM_COPY } from "@/constants/job-form-copy";
import { useJobAttachments, type JobAttachments } from "@/hooks/useJobAttachments";
import { createOffer, updateOffer, type Offer } from "@/lib/api/offers";
import { savedDay, toCreatePayload, toFormValues, toUpdatePayload } from "@/lib/jobs/job-form-mapping";
import { createJobFormSchema, type JobFormOutput, type JobFormValues } from "@/lib/jobs/job-form.schema";
import { showApiError } from "@/lib/scope/show-api-error";
import { useAuthStore } from "@/stores/auth-store";
import type { OfferStatus } from "@/types/client-offer.types";

export type JobFormMode = "create" | "edit";

/** A proposal was chosen, so the scope is already copied to an order. */
const LOCKED_STATUSES: ReadonlySet<OfferStatus> = new Set<OfferStatus>(["HIRING", "FILLED", "COMPLETED"]);

export const isJobLocked = (offer: Offer | undefined): boolean =>
  offer !== undefined && LOCKED_STATUSES.has(offer.status);

export interface UseJobFormParams {
  mode: JobFormMode;
  offer?: Offer;
  /** `failedFiles` is how many attachments didn't make it. The job itself is saved. */
  onSaved: (offer: Offer, failedFiles: number) => void;
}

export interface UseJobFormResult {
  form: UseFormReturn<JobFormValues, unknown, JobFormOutput>;
  attachments: JobAttachments;
  submit: (event?: React.BaseSyntheticEvent) => Promise<void>;
  isSubmitting: boolean;
  apiError: string | null;
  dismissApiError: () => void;
  isLocked: boolean;
}

/** One form for a new job and for an edited one. */
export function useJobForm({ mode, offer, onSaved }: UseJobFormParams): UseJobFormResult {
  const token = useAuthStore((state) => state.token);
  const copy = JOB_FORM_COPY[mode];
  const schema = useMemo(() => createJobFormSchema(offer && savedDay(offer)), [offer]);
  const form = useForm<JobFormValues, unknown, JobFormOutput>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: toFormValues(offer),
  });
  const attachments = useJobAttachments(offer?.attachments ?? []);
  const [apiError, setApiError] = useState<string | null>(null);

  const submit = form.handleSubmit(async (values) => {
    setApiError(null);
    if (!token) {
      setApiError(`${copy.failed} ${JOB_FORM_COPY.signedOut}`);
      return;
    }
    let saved: Offer;
    try {
      saved = offer
        ? await updateOffer(token, offer.id, toUpdatePayload(values, offer))
        : await createOffer(token, toCreatePayload(values));
    } catch (cause) {
      console.error("Failed to save the job:", cause);
      setApiError(`${copy.failed} ${showApiError(form, cause)}`);
      return;
    }
    onSaved(saved, await attachments.sync(token, saved.id));
  });

  return {
    form,
    attachments,
    submit,
    isSubmitting: form.formState.isSubmitting,
    apiError,
    dismissApiError: () => setApiError(null),
    isLocked: isJobLocked(offer),
  };
}
