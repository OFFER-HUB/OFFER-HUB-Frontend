"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ServiceForm } from "@/components/services/service-form";
import { WorkspaceHeader } from "@/components/workspace";
import { SERVICE_FORM_COPY } from "@/constants/service-form-copy";
import { useModeStore } from "@/stores/mode-store";

const SERVICES_HREF = "/app/freelancer/services";

export default function NewServicePage(): React.JSX.Element {
  const router = useRouter();
  const { setMode } = useModeStore();

  useEffect(() => {
    setMode("freelancer");
  }, [setMode]);

  return (
    <div className="mx-auto w-full max-w-[1340px] space-y-6 pb-6">
      <WorkspaceHeader
        backHref={SERVICES_HREF}
        backLabel="My services"
        title={SERVICE_FORM_COPY.create.title}
        subtitle={SERVICE_FORM_COPY.create.subtitle}
      />
      <ServiceForm mode="create" cancelHref={SERVICES_HREF} onSaved={({ id }) => router.push(`${SERVICES_HREF}/${id}`)} />
    </div>
  );
}
