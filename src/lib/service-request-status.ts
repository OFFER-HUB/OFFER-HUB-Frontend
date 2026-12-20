import type { ServiceRequest } from "@/types/service-request.types";
import type { ServiceRequestStatus } from "@/types/service.types";

/** The status to show: a request past its 48 hours is expired even before the API's timer marks it. */
export function requestStatus(
  request: Pick<ServiceRequest, "status" | "expiresAt">,
  now: number = Date.now()
): ServiceRequestStatus {
  return request.status === "REQUESTED" && Date.parse(request.expiresAt) <= now ? "EXPIRED" : request.status;
}
