"use client";

import { useFormContext } from "react-hook-form";
import { FeeBreakdownNote } from "@/components/fees/FeeBreakdownNote";
import { AmountInput, Field, FormSection, MilestonesField } from "@/components/scope";
import { SERVICE_FORM_COPY } from "@/constants/service-form-copy";
import type { ServiceFormValues } from "@/lib/services/service-form.schema";

export function ServicePricingSection({ disabled }: { disabled: boolean }): React.JSX.Element {
  const { register, watch, formState } = useFormContext<ServiceFormValues>();
  const error = formState.errors.price?.message;

  return (
    <FormSection number={3} title={SERVICE_FORM_COPY.sections.pricing} disabled={disabled}>
      <Field label={SERVICE_FORM_COPY.price.label} hint={SERVICE_FORM_COPY.price.hint} error={error}>
        {(aria) => <AmountInput {...aria} {...register("price")} hasError={Boolean(error)} />}
      </Field>
      <FeeBreakdownNote amount={watch("price")} audience="freelancer" />
      <MilestonesField totalName="price" />
    </FormSection>
  );
}
