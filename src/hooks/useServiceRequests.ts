"use client";

import { useCallback, useEffect, useState } from "react";
import { listMyServiceRequests } from "@/lib/api/service-requests";
import { useAuthStore } from "@/stores/auth-store";
import type { ServiceRequestDetails, ServiceRequestRole } from "@/types/service-request.types";
import type { ServiceRequestStatus } from "@/types/service.types";

export interface UseServiceRequestsResult {
  requests: ServiceRequestDetails[];
  isLoading: boolean;
  hasError: boolean;
  refetch: () => Promise<void>;
}

/** The requests of one side, newest first. */
export function useServiceRequests({
  role,
  status,
}: {
  role: ServiceRequestRole;
  status?: ServiceRequestStatus;
}): UseServiceRequestsResult {
  const token = useAuthStore((state) => state.token);
  const [requests, setRequests] = useState<ServiceRequestDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const refetch = useCallback(async (): Promise<void> => {
    if (!token) return;
    try {
      setRequests(await listMyServiceRequests(token, { role, status }));
      setHasError(false);
    } catch (error) {
      console.error("Failed to load the service requests:", error);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  }, [token, role, status]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return { requests, isLoading, hasError, refetch };
}
