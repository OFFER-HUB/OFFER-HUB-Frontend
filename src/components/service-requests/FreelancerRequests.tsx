"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ICON_PATHS } from "@/components/ui/Icon";
import { LoadingState } from "@/components/ui/LoadingState";
import { ANSWER_COPY } from "@/constants/service-requests-copy";
import { useServiceRequests, type UseServiceRequestsResult } from "@/hooks/useServiceRequests";
import { requestStatus } from "@/lib/service-request-status";
import { ServiceRequestsList } from "./ServiceRequestsList";

const isWaiting = (request: UseServiceRequestsResult["requests"][number]): boolean =>
  requestStatus(request) === "REQUESTED";

export function countWaiting(requests: UseServiceRequestsResult["requests"]): number {
  return requests.filter(isWaiting).length;
}

/** The Requests tab of My services: what waits for an answer, then the rest. */
export function FreelancerRequests({ data }: { data: UseServiceRequestsResult }): React.JSX.Element {
  const { requests, isLoading, hasError, refetch } = data;
  const onChanged = (): void => void refetch();

  if (isLoading) return <LoadingState variant="card" message="Loading requests..." />;
  if (hasError && requests.length === 0) {
    return <ErrorState variant="card" title={ANSWER_COPY.loadError} message="Check your connection and try again." onRetry={onChanged} />;
  }
  if (requests.length === 0) {
    return <EmptyState variant="card" icon={ICON_PATHS.document} title={ANSWER_COPY.emptyTitle} message={ANSWER_COPY.emptyBody} />;
  }

  const groups = [
    { title: ANSWER_COPY.newTitle, items: requests.filter(isWaiting) },
    { title: ANSWER_COPY.pastTitle, items: requests.filter((r) => !isWaiting(r)) },
  ];
  return (
    <div className="space-y-8">
      {groups.map(({ title, items }) => (
        // The dialogs live in the list, so an empty group stays mounted while one is open
        <section key={title} aria-label={title} className="space-y-4">
          {items.length > 0 && <h2 className="text-title font-bold text-text-primary">{title}</h2>}
          <ServiceRequestsList requests={items} onChanged={onChanged} />
        </section>
      ))}
    </div>
  );
}

/** On Home: only the requests that wait for an answer, and nothing when there are none. */
export function PendingRequests(): React.JSX.Element {
  const { requests, refetch } = useServiceRequests({ role: "freelancer", status: "REQUESTED" });
  const waiting = requests.filter(isWaiting);

  return (
    <section aria-label={ANSWER_COPY.homeTitle} className={waiting.length > 0 ? "space-y-4" : "hidden"}>
      <h2 className="text-title font-bold text-text-primary">{ANSWER_COPY.homeTitle}</h2>
      <ServiceRequestsList requests={waiting} onChanged={() => void refetch()} />
    </section>
  );
}
