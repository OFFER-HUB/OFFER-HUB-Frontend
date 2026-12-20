import { API_URL } from "@/config/api";
import type {
  AcceptServiceRequestPayload,
  AcceptServiceRequestResult,
  CreateServiceRequestPayload,
  ServiceRequest,
  ServiceRequestApiError,
  ServiceRequestDetails,
  ServiceRequestRole,
} from "@/types/service-request.types";
import type { ServiceRequestStatus } from "@/types/service.types";

/** The most the API returns in one page. */
const PAGE_SIZE = 100;

async function call<T>(
  token: string,
  path: string,
  options: { body?: object; method?: "GET" | "POST"; idempotencyKey?: string } = {}
): Promise<T> {
  const { body, method = "GET", idempotencyKey } = options;
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body && { "Content-Type": "application/json" }),
      ...(idempotencyKey && { "Idempotency-Key": idempotencyKey }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });

  const answer = await response.json().catch(() => null);
  if (!response.ok) {
    const error: ServiceRequestApiError = new Error(answer?.error?.message || "Request failed");
    error.code = answer?.error?.code;
    error.details = answer?.error?.details;
    error.status = response.status;
    throw error;
  }
  return answer.data;
}

/** Client: ask for a service. Send the same key when retrying. */
export function createServiceRequest(
  token: string,
  serviceId: string,
  payload: CreateServiceRequestPayload,
  idempotencyKey: string
): Promise<ServiceRequest> {
  return call(token, `/services/${serviceId}/requests`, { method: "POST", body: payload, idempotencyKey });
}

/** The newest 100 requests of one side. */
export async function listMyServiceRequests(
  token: string,
  { role, status }: { role: ServiceRequestRole; status?: ServiceRequestStatus }
): Promise<ServiceRequestDetails[]> {
  const params = new URLSearchParams({
    role: role === "freelancer" ? "seller" : "client",
    limit: String(PAGE_SIZE),
    ...(status && { status }),
  });
  const page = await call<{ data?: ServiceRequestDetails[] }>(token, `/service-requests?${params}`);
  return page?.data ?? [];
}

export function getServiceRequest(token: string, id: string): Promise<ServiceRequestDetails> {
  return call(token, `/service-requests/${id}`);
}

/** Freelancer: accept, which creates the order the client pays. Send the same key when retrying. */
export function acceptServiceRequest(
  token: string,
  id: string,
  payload: AcceptServiceRequestPayload,
  idempotencyKey: string
): Promise<AcceptServiceRequestResult> {
  return call(token, `/service-requests/${id}/accept`, { method: "POST", body: payload, idempotencyKey });
}

export function declineServiceRequest(token: string, id: string, reason: string): Promise<ServiceRequest> {
  return call(token, `/service-requests/${id}/decline`, { method: "POST", body: { reason } });
}

/** Client: take the request back while nobody answered it. */
export function cancelServiceRequest(token: string, id: string): Promise<ServiceRequest> {
  return call(token, `/service-requests/${id}/cancel`, { method: "POST" });
}
