"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { JobForm } from "@/components/jobs/job-form";
import { OrderStatusBanner } from "@/components/orders/OrderStatusBanner";
import { ScopeFormSkeleton } from "@/components/scope";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ICON_PATHS } from "@/components/ui/Icon";
import { WorkspaceHeader } from "@/components/workspace";
import { JOB_FORM_COPY } from "@/constants/job-form-copy";
import { useJobToEdit } from "@/hooks/useJobToEdit";
import { useModeStore } from "@/stores/mode-store";

export default function EditJobPage(): React.JSX.Element {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const failedOnCreate = Number(useSearchParams().get("failedFiles")) || 0;
  const { setMode } = useModeStore();
  const { offer, orderId, isLoading, isNotFound, retry } = useJobToEdit(id);
  const [fileNotice, setFileNotice] = useState(failedOnCreate > 0 ? JOB_FORM_COPY.uploadsFailed(failedOnCreate) : null);
  const detailHref = `/app/client/offers/${id}`;

  useEffect(() => {
    setMode("client");
  }, [setMode]);

  if (isNotFound) {
    return (
      <EmptyState
        icon={ICON_PATHS.briefcase}
        title="Job not found"
        message="The job you are trying to edit does not exist or has been removed."
        linkHref="/app/client/offers"
        linkText="Back to my jobs"
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1340px] space-y-6 pb-6">
      <WorkspaceHeader
        backHref={detailHref}
        backLabel="Back to the job"
        title={JOB_FORM_COPY.edit.title}
        subtitle={JOB_FORM_COPY.edit.subtitle}
      />
      <OrderStatusBanner tone="error" message={fileNotice} onDismiss={() => setFileNotice(null)} />
      {isLoading ? (
        <ScopeFormSkeleton label="Loading job…" />
      ) : offer ? (
        <JobForm
          mode="edit"
          offer={offer}
          orderId={orderId}
          cancelHref={detailHref}
          onSaved={(_, failedFiles) => {
            if (failedFiles === 0) router.push(detailHref);
            else {
              setFileNotice(JOB_FORM_COPY.filesNotSaved(failedFiles));
              window.scrollTo({ top: 0 });
            }
          }}
        />
      ) : (
        <ErrorState
          variant="card"
          title={JOB_FORM_COPY.loadFailed}
          message={JOB_FORM_COPY.loadFailedBody}
          retryLabel="Retry"
          onRetry={retry}
        />
      )}
    </div>
  );
}
