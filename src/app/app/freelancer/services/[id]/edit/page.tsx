"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ScopeFormSkeleton } from "@/components/scope";
import { ServiceForm } from "@/components/services/service-form";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ICON_PATHS } from "@/components/ui/Icon";
import { WorkspaceHeader } from "@/components/workspace";
import { SERVICE_FORM_COPY } from "@/constants/service-form-copy";
import { useServiceToEdit } from "@/hooks/useServiceToEdit";
import { useModeStore } from "@/stores/mode-store";

export default function EditServicePage(): React.JSX.Element {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { setMode } = useModeStore();
  const { service, hasOrders, isLoading, isNotFound, retry } = useServiceToEdit(id);
  const detailHref = `/app/freelancer/services/${id}`;

  useEffect(() => {
    setMode("freelancer");
  }, [setMode]);

  if (isNotFound) {
    return (
      <EmptyState
        icon={ICON_PATHS.briefcase}
        title="Service not found"
        message="The service you are trying to edit does not exist or has been removed."
        linkHref="/app/freelancer/services"
        linkText="Back to my services"
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1340px] space-y-6 pb-6">
      <WorkspaceHeader
        backHref={detailHref}
        backLabel="Back to the service"
        title={SERVICE_FORM_COPY.edit.title}
        subtitle={SERVICE_FORM_COPY.edit.subtitle}
      />
      {isLoading ? (
        <ScopeFormSkeleton label={SERVICE_FORM_COPY.loading} />
      ) : service ? (
        <ServiceForm
          mode="edit"
          service={service}
          hasOrders={hasOrders}
          cancelHref={detailHref}
          onSaved={() => router.push(`${detailHref}?updated=true`)}
        />
      ) : (
        <ErrorState
          variant="card"
          title={SERVICE_FORM_COPY.loadFailed}
          message={SERVICE_FORM_COPY.loadFailedBody}
          retryLabel="Retry"
          onRetry={retry}
        />
      )}
    </div>
  );
}
