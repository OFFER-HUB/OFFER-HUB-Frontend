"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { JobForm } from "@/components/jobs/job-form";
import { WorkspaceHeader } from "@/components/workspace";
import { JOB_FORM_COPY } from "@/constants/job-form-copy";
import { useModeStore } from "@/stores/mode-store";

const JOBS_HREF = "/app/client/offers";

export default function NewJobPage(): React.JSX.Element {
  const router = useRouter();
  const { setMode } = useModeStore();

  useEffect(() => {
    setMode("client");
  }, [setMode]);

  return (
    <div className="mx-auto w-full max-w-[1340px] space-y-6 pb-6">
      <WorkspaceHeader
        backHref={JOBS_HREF}
        backLabel="My jobs"
        title={JOB_FORM_COPY.create.title}
        subtitle={JOB_FORM_COPY.create.subtitle}
      />
      <JobForm
        mode="create"
        cancelHref={JOBS_HREF}
        onSaved={({ id }, failedFiles) =>
          router.push(failedFiles > 0 ? `${JOBS_HREF}/${id}/edit?failedFiles=${failedFiles}` : `${JOBS_HREF}/${id}`)
        }
      />
    </div>
  );
}
