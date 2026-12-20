"use client";

import { useParams } from "next/navigation";
import { ServiceRequestDetail } from "@/components/service-requests/ServiceRequestDetail";
import { ServiceRequestsList } from "@/components/service-requests/ServiceRequestsList";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ICON_PATHS } from "@/components/ui/Icon";
import { LoadingState } from "@/components/ui/LoadingState";
import { STATUS_PAGE_COPY } from "@/constants/service-requests-copy";
import { useServiceRequest } from "@/hooks/useServiceRequest";
import { useAuthStore } from "@/stores/auth-store";

/** A service request. Notifications open it for both sides, so the freelancer can answer here too. */
export default function ServiceRequestPage(): React.JSX.Element {
  const params = useParams();
  const userId = useAuthStore((state) => state.user?.id);
  const { request, isLoading, isNotFound, refetch } = useServiceRequest(typeof params.id === "string" ? params.id : "");
  const onChanged = (): void => void refetch();

  if (isLoading) return <LoadingState variant="card" message="Loading request..." />;
  if (!request) {
    return isNotFound ? (
      <EmptyState variant="card" icon={ICON_PATHS.search} message={STATUS_PAGE_COPY.notFound} />
    ) : (
      <ErrorState variant="card" title={STATUS_PAGE_COPY.loadError} message="Check your connection and try again." onRetry={onChanged} />
    );
  }
  if (request.service.user.id === userId) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6 pb-6">
        <h1 className="text-2xl font-bold text-text-primary">{request.service.title}</h1>
        <ServiceRequestsList requests={[request]} onChanged={onChanged} />
      </div>
    );
  }
  return <ServiceRequestDetail request={request} onChanged={onChanged} />;
}
