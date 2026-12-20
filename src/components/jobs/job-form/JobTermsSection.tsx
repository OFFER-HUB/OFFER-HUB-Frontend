"use client";

import { Controller, useFormContext } from "react-hook-form";
import { FeeBreakdownNote } from "@/components/fees/FeeBreakdownNote";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/DatePicker";
import { JOB_FORM_COPY, JOB_LIMITS } from "@/constants/job-form-copy";
import { dayFromNow } from "@/lib/calendar-day";
import { cn } from "@/lib/cn";
import { reviewDaysFor, type JobFormValues } from "@/lib/jobs/job-form.schema";
import { FieldError, inputClass, JobField, JobSection } from "./JobField";

function RevisionsStepper({ value, onChange }: { value: number; onChange: (value: number) => void }): React.JSX.Element {
  const { label, hint, less, more } = JOB_FORM_COPY.revisions;
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-body font-semibold text-text-primary">{label}</p>
      <div className="flex items-center gap-3">
        <Button type="button" variant="secondary" aria-label={less} disabled={value <= 0} onClick={() => onChange(value - 1)}>−</Button>
        <output aria-live="polite" className="min-w-11 rounded-xl bg-background px-4 py-2.5 text-center text-body font-semibold text-text-primary shadow-inset">
          {value}
        </output>
        <Button
          type="button"
          variant="secondary"
          aria-label={more}
          disabled={value >= JOB_LIMITS.revisions.max}
          onClick={() => onChange(value + 1)}
        >
          +
        </Button>
      </div>
      <p className="mt-1 text-helper text-text-secondary">{hint}</p>
    </div>
  );
}

export function JobTermsSection({ disabled }: { disabled: boolean }): React.JSX.Element {
  const { register, control, watch, formState } = useFormContext<JobFormValues>();
  const { errors } = formState;
  const budget = watch("budget");
  const reviewDays = reviewDaysFor(budget);

  return (
    <JobSection number={3} title={JOB_FORM_COPY.sections.terms} disabled={disabled}>
      <div className="grid gap-5 sm:grid-cols-2">
        <JobField label={JOB_FORM_COPY.budget.label} hint={JOB_FORM_COPY.budget.hint} error={errors.budget?.message}>
          {(aria) => (
            <div className="relative">
              <span aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-body text-text-secondary">$</span>
              <input
                {...aria}
                {...register("budget")}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="300.00"
                className={cn(inputClass(Boolean(errors.budget)), "pl-8 pr-16")}
              />
              <span aria-hidden="true" className="absolute right-4 top-1/2 -translate-y-1/2 text-helper text-text-secondary">USDC</span>
            </div>
          )}
        </JobField>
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
        <Controller
          control={control}
          name="revisionsIncluded"
          render={({ field }) => <RevisionsStepper value={field.value} onChange={field.onChange} />}
        />
        <div>
          <p className="mb-2 text-body font-semibold text-text-primary">{JOB_FORM_COPY.review.label}</p>
          <p aria-live="polite" className="rounded-xl bg-background px-4 py-2.5 text-body font-semibold text-text-primary shadow-inset">
            {JOB_FORM_COPY.review.value(reviewDays)}
          </p>
          <p className="mt-1 text-helper text-text-secondary">{JOB_FORM_COPY.review.hint(reviewDays)}</p>
        </div>
      </div>
    </JobSection>
  );
}
