"use client";

import { FormProvider } from "react-hook-form";
import { BasicsSection, ScopeFormLayout } from "@/components/scope";
import { ButtonLink } from "@/components/ui/Button";
import { ActionBanner } from "@/components/workspace";
import { JOB_FORM_COPY } from "@/constants/job-form-copy";
import { useJobForm, type UseJobFormParams } from "@/hooks/useJobForm";
import { JobAttachmentsSection } from "./JobAttachmentsSection";
import { JobCardPreview } from "./JobCardPreview";
import { JobScopeSection } from "./JobScopeSection";
import { JobTermsSection } from "./JobTermsSection";

interface JobFormProps extends UseJobFormParams {
  cancelHref: string;
  /** The order that has the scope, once a proposal was chosen. */
  orderId?: string | null;
}

/** Posts a job or edits one: the scope written here is what every delivery is checked against. */
export function JobForm({ cancelHref, orderId, ...params }: JobFormProps): React.JSX.Element {
  const { form, attachments, submit, isSubmitting, apiError, dismissApiError, isLocked } = useJobForm(params);
  const isDisabled = isLocked || isSubmitting;

  return (
    <FormProvider {...form}>
      <ScopeFormLayout
        onSubmit={submit}
        copy={JOB_FORM_COPY[params.mode]}
        previewCopy={JOB_FORM_COPY.preview}
        preview={<JobCardPreview values={form.watch()} />}
        banner={
          isLocked && (
            <ActionBanner
              variant="info"
              title={JOB_FORM_COPY.locked}
              secondary={
                orderId && (
                  <ButtonLink href={`/app/orders/${orderId}`} variant="secondary">{JOB_FORM_COPY.goToOrder}</ButtonLink>
                )
              }
            />
          )
        }
        apiError={apiError}
        onDismissApiError={dismissApiError}
        isIncomplete={!form.formState.isValid}
        isSubmitting={isSubmitting}
        isLocked={isLocked}
        cancelHref={cancelHref}
      >
        <BasicsSection heading={JOB_FORM_COPY.sections.basics} copy={JOB_FORM_COPY} disabled={isDisabled} />
        <JobScopeSection disabled={isDisabled} />
        <JobTermsSection disabled={isDisabled} />
        <JobAttachmentsSection attachments={attachments} disabled={isDisabled} />
      </ScopeFormLayout>
    </FormProvider>
  );
}
