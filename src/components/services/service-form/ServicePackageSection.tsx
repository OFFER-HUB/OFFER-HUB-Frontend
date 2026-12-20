"use client";

import { Controller, useFormContext } from "react-hook-form";
import { EditableListField, Field, FormSection, inputClass, ReviewWindow, RevisionsField } from "@/components/scope";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { SERVICE_FORM_COPY } from "@/constants/service-form-copy";
import { cn } from "@/lib/cn";
import { CRITERIA_EXAMPLES } from "@/lib/jobs/criteria-examples";
import type { ServiceFormValues } from "@/lib/services/service-form.schema";
import type { ServiceCategory } from "@/types/service.types";
import { FormatChipsInput } from "./FormatChipsInput";

export function ServicePackageSection({ disabled }: { disabled: boolean }): React.JSX.Element {
  const { register, control, watch, formState } = useFormContext<ServiceFormValues>();
  const { errors } = formState;
  const [category, price] = watch(["category", "price"]);

  return (
    <FormSection number={2} title={SERVICE_FORM_COPY.sections.package} disabled={disabled}>
      <EditableListField name="deliverables" copy={SERVICE_FORM_COPY.deliverables} />
      <EditableListField
        name="acceptanceCriteria"
        copy={SERVICE_FORM_COPY.criteria}
        examples={CRITERIA_EXAMPLES[category as ServiceCategory] ?? CRITERIA_EXAMPLES.OTHER}
        examplesLabel={SERVICE_FORM_COPY.examples}
      />
      <Controller
        control={control}
        name="formats"
        render={({ field, fieldState: { error } }) => (
          <FormatChipsInput value={field.value} onChange={field.onChange} error={error?.message} disabled={disabled} />
        )}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label={SERVICE_FORM_COPY.deliveryDays.label}
          hint={SERVICE_FORM_COPY.deliveryDays.hint}
          error={errors.deliveryDays?.message}
        >
          {(aria) => (
            <div className="relative">
              <input
                {...aria}
                {...register("deliveryDays")}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="5"
                className={cn(inputClass(Boolean(errors.deliveryDays)), "pr-16")}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-helper text-text-secondary">
                {SERVICE_FORM_COPY.deliveryDays.suffix}
              </span>
            </div>
          )}
        </Field>
        <RevisionsField hint={SERVICE_FORM_COPY.revisions.hint} />
      </div>
      <ReviewWindow amount={price} hint={SERVICE_FORM_COPY.review.hint} />
      <p className="flex items-start gap-3 rounded-xl bg-background p-4 text-body font-semibold text-text-primary shadow-inset">
        <Icon path={ICON_PATHS.lock} size="sm" className="mt-0.5 shrink-0 text-primary" />
        {SERVICE_FORM_COPY.scopeNote}
      </p>
    </FormSection>
  );
}
