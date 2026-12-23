"use client";

import { Controller, useFormContext } from "react-hook-form";
import { FeeBreakdownNote } from "@/components/fees/FeeBreakdownNote";
import { AmountInput, Field, FieldError, FormSection, MilestonesField, ReviewWindow, RevisionsField } from "@/components/scope";
import { DatePicker } from "@/components/ui/DatePicker";
import { JOB_FORM_COPY } from "@/constants/job-form-copy";
import { dayFromNow } from "@/lib/calendar-day";
import type { JobFormValues } from "@/lib/jobs/job-form.schema";

export function JobTermsSection({ disabled }: { disabled: boolean }): React.JSX.Element {
  const { register, control, watch, formState } = useFormContext<JobFormValues>();
  const { errors } = formState;
  const budget = watch("budget");

  return (
    <FormSection number={3} title={JOB_FORM_COPY.sections.terms} disabled={disabled}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={JOB_FORM_COPY.budget.label} hint={JOB_FORM_COPY.budget.hint} error={errors.budget?.message}>
          {(aria) => <AmountInput {...aria} {...register("budget")} hasError={Boolean(errors.budget)} />}
        </Field>
        <Controller
          control={control}
          name="deadline"
          render={({ field, fieldState: { error } }) => (
            <div>
              <p className="mb-2 text-body font-semibold text-text-primary">{JOB_FORM_COPY.deadline.label}</p>
              <DatePicker
                ref={field.ref}
                aria-label={JOB_FORM_COPY.deadline.label}
                value={field.value}
                minDate={dayFromNow(1)}
                error={Boolean(error)}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
              <div className="mt-1 text-helper">
                {error ? <FieldError>{error.message}</FieldError> : <p className="text-text-secondary">{JOB_FORM_COPY.deadline.hint}</p>}
              </div>
            </div>
          )}
        />
      </div>
      <FeeBreakdownNote amount={budget} audience="client" showRefundNote />
      <div className="grid gap-5 sm:grid-cols-2">
        <RevisionsField hint={JOB_FORM_COPY.revisions.hint} />
        <ReviewWindow amount={budget} hint={JOB_FORM_COPY.review.hint} />
      </div>
      <MilestonesField totalName="budget" />
    </FormSection>
  );
}
