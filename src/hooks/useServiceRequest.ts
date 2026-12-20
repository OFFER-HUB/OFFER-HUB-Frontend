"use client";

import { useCallback, useEffect, useState } from "react";
import { getServiceRequest } from "@/lib/api/service-requests";
import { useAuthStore } from "@/stores/auth-store";
import type { ServiceRequestApiError, ServiceRequestDetails } from "@/types/service-request.types";

const POLL_MS = 30_000;

export interface UseServiceRequestResult {
  request: ServiceRequestDetails | null;
  isLoading: boolean;
  /** The request doesn't exist, or it isn't the signed-in user's. */
  isNotFound: boolean;
  refetch: () => Promise<void>;
}

/** One request. Asks again every 30 seconds while nobody answered it and the tab is visible. */
export function useServiceRequest(id: string): UseServiceRequestResult {
  const token = useAuthStore((state) => state.token);
  const [request, setRequest] = useState<ServiceRequestDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);

  const refetch = useCallback(async (): Promise<void> => {
    if (!token) return;
    try {
      setRequest(await getServiceRequest(token, id));
      setIsNotFound(false);
    } catch (error) {
      console.error("Failed to load the service request:", error);
      setIsNotFound((error as ServiceRequestApiError).status === 404);
    } finally {
      setIsLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const isWaiting = request?.status === "REQUESTED";
  useEffect(() => {
    if (!isWaiting) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refetch();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [isWaiting, refetch]);

  return { request, isLoading, isNotFound, refetch };
}
