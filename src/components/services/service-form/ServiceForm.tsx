"use client";

import { FormProvider } from "react-hook-form";
import { BasicsSection, ScopeFormLayout } from "@/components/scope";
import { ActionBanner } from "@/components/workspace";
import { SERVICE_FORM_COPY } from "@/constants/service-form-copy";
import { useServiceForm, type UseServiceFormParams } from "@/hooks/useServiceForm";
import { ServiceCardPreview } from "./ServiceCardPreview";
import { ServicePackageSection } from "./ServicePackageSection";
import { ServicePricingSection } from "./ServicePricingSection";

interface ServiceFormProps extends UseServiceFormParams {
  cancelHref: string;
  /** Says that what is saved here doesn't change them. */
  hasOrders?: boolean;
}

/** Publishes a service or edits one: the package written here is copied to every order. */
export function ServiceForm({ cancelHref, hasOrders = false, ...params }: ServiceFormProps): React.JSX.Element {
  const { form, submit, isSubmitting, apiError, dismissApiError } = useServiceForm(params);

  return (
    <FormProvider {...form}>
      <ScopeFormLayout
        onSubmit={submit}
        copy={SERVICE_FORM_COPY[params.mode]}
        previewCopy={SERVICE_FORM_COPY.preview}
        preview={<ServiceCardPreview values={form.watch()} />}
        banner={hasOrders && <ActionBanner variant="info" title={SERVICE_FORM_COPY.hasOrders} />}
        apiError={apiError}
        onDismissApiError={dismissApiError}
        isIncomplete={!form.formState.isValid}
        isSubmitting={isSubmitting}
        cancelHref={cancelHref}
      >
        <BasicsSection heading={SERVICE_FORM_COPY.sections.basics} copy={SERVICE_FORM_COPY} disabled={isSubmitting} />
        <ServicePackageSection disabled={isSubmitting} />
        <ServicePricingSection disabled={isSubmitting} />
      </ScopeFormLayout>
    </FormProvider>
  );
}
