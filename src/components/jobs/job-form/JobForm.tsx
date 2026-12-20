"use client";

import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { OrderStatusBanner } from "@/components/orders/OrderStatusBanner";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { ActionBanner } from "@/components/workspace";
import { JOB_FORM_COPY } from "@/constants/job-form-copy";
import { useJobForm, type UseJobFormParams } from "@/hooks/useJobForm";
import { JobAttachmentsSection } from "./JobAttachmentsSection";
import { JobBasicsSection } from "./JobBasicsSection";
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
  const copy = JOB_FORM_COPY[params.mode];
  const { form, attachments, submit, isSubmitting, apiError, dismissApiError, isLocked } = useJobForm(params);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const values = form.watch();
  const isDisabled = isLocked || isSubmitting;
  const isIncomplete = !form.formState.isValid;

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-6"
      >
        <div className="min-w-0 space-y-3 lg:col-span-8 lg:space-y-6">
          {isLocked && (
            <ActionBanner
              variant="info"
              title={JOB_FORM_COPY.locked}
              secondary={
                orderId && (
                  <ButtonLink href={`/app/orders/${orderId}`} variant="secondary">{JOB_FORM_COPY.goToOrder}</ButtonLink>
                )
              }
            />
          )}
          <OrderStatusBanner tone="error" message={apiError} onDismiss={dismissApiError} />
          <Button
            type="button"
            variant="secondary"
            fullWidth
            className="lg:hidden"
            iconLeft={<Icon path={ICON_PATHS.eye} size="sm" />}
            onClick={() => setIsPreviewOpen(true)}
          >
            {JOB_FORM_COPY.preview.open}
          </Button>

          <JobBasicsSection disabled={isDisabled} />
          <JobScopeSection disabled={isDisabled} />
          <JobTermsSection disabled={isDisabled} />
          <JobAttachmentsSection attachments={attachments} disabled={isDisabled} />

          {!isLocked && (
            <Card padding="none" className="sticky bottom-3 z-10 p-4">
              {isIncomplete && <p id="job-form-incomplete" className="mb-3 text-helper text-text-secondary">{copy.incomplete}</p>}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
                <ButtonLink href={cancelHref} variant="tertiary">{JOB_FORM_COPY.cancel}</ButtonLink>
                {/* Not `disabled`, so a click on an incomplete form can show what is missing */}
                <Button
                  type="submit"
                  loading={isSubmitting}
                  aria-disabled={isIncomplete || undefined}
                  aria-describedby={isIncomplete ? "job-form-incomplete" : undefined}
                  title={isIncomplete ? copy.incomplete : undefined}
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                >
                  {isSubmitting ? copy.submitting : copy.submit}
                </Button>
              </div>
            </Card>
          )}
        </div>

        <aside aria-label={JOB_FORM_COPY.preview.title} className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-(--app-sticky-top) pt-4">
            <h2 className="mb-3 text-title font-semibold text-text-primary">{JOB_FORM_COPY.preview.title}</h2>
            <JobCardPreview values={values} />
          </div>
        </aside>
      </form>
      <Modal isOpen={isPreviewOpen} title={JOB_FORM_COPY.preview.title} onClose={() => setIsPreviewOpen(false)}>
        <JobCardPreview values={values} />
      </Modal>
    </FormProvider>
  );
}
