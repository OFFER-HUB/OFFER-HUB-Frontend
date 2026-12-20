"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type UseFormReturn } from "react-hook-form";
import { SERVICE_FORM_COPY } from "@/constants/service-form-copy";
import { createService, updateService } from "@/lib/api/services";
import { showApiError } from "@/lib/scope/show-api-error";
import { toServiceFormValues, toServicePayload } from "@/lib/services/service-form-mapping";
import { serviceFormSchema, type ServiceFormOutput, type ServiceFormValues } from "@/lib/services/service-form.schema";
import { useAuthStore } from "@/stores/auth-store";
import type { Service } from "@/types/service.types";

export interface UseServiceFormParams {
  mode: "create" | "edit";
  service?: Service;
  onSaved: (service: Service) => void;
}

export interface UseServiceFormResult {
  form: UseFormReturn<ServiceFormValues, unknown, ServiceFormOutput>;
  submit: (event?: React.BaseSyntheticEvent) => Promise<void>;
  isSubmitting: boolean;
  apiError: string | null;
  dismissApiError: () => void;
}

/** One form for a new service and for an edited one. */
export function useServiceForm({ mode, service, onSaved }: UseServiceFormParams): UseServiceFormResult {
  const token = useAuthStore((state) => state.token);
  const copy = SERVICE_FORM_COPY[mode];
  const form = useForm<ServiceFormValues, unknown, ServiceFormOutput>({
    resolver: zodResolver(serviceFormSchema),
    mode: "onTouched",
    defaultValues: toServiceFormValues(service),
  });
  const [apiError, setApiError] = useState<string | null>(null);

  const submit = form.handleSubmit(async (values) => {
    setApiError(null);
    if (!token) {
      setApiError(`${copy.failed} ${SERVICE_FORM_COPY.signedOut}`);
      return;
    }
    try {
      const payload = toServicePayload(values);
      onSaved(service ? await updateService(token, service.id, payload) : await createService(token, payload));
    } catch (cause) {
      console.error("Failed to save the service:", cause);
      setApiError(`${copy.failed} ${showApiError(form, cause)}`);
    }
  });

  return {
    form,
    submit,
    isSubmitting: form.formState.isSubmitting,
    apiError,
    dismissApiError: () => setApiError(null),
  };
}
