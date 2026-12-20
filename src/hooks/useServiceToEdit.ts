"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormApiError } from "@/lib/api/form-error";
import { listMyServiceRequests } from "@/lib/api/service-requests";
import { getServiceById } from "@/lib/api/services";
import { useAuthStore } from "@/stores/auth-store";
import type { Service } from "@/types/service.types";

export interface ServiceToEdit {
  service: Service | null;
  /** Clients already ordered it or asked for it. */
  hasOrders: boolean;
  isLoading: boolean;
  /** The service does not exist, or is not the signed-in user's. */
  isNotFound: boolean;
  retry: () => void;
}

async function hasOrdersOrRequests(token: string, service: Service): Promise<boolean> {
  if (service.totalOrders > 0) return true;
  try {
    const requests = await listMyServiceRequests(token, { role: "freelancer", status: "REQUESTED" });
    return requests.some(({ serviceId }) => serviceId === service.id);
  } catch (cause) {
    // Only a notice is missing without it
    console.error("Failed to load the requests of the service:", cause);
    return false;
  }
}

export function useServiceToEdit(serviceId: string): ServiceToEdit {
  const token = useAuthStore((state) => state.token);
  const userId = useAuthStore((state) => state.user?.id);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Omit<ServiceToEdit, "retry">>({
    service: null,
    hasOrders: false,
    isLoading: true,
    isNotFound: false,
  });

  useEffect(() => {
    // No token yet means the store has not loaded, so it keeps loading
    if (!token) return;
    let isActive = true;

    async function load(authToken: string): Promise<void> {
      try {
        const service = await getServiceById(authToken, serviceId);
        // The API shows any service to anybody, but only the owner can change it
        const isNotFound = userId !== undefined && service.userId !== userId;
        const hasOrders = !isNotFound && (await hasOrdersOrRequests(authToken, service));
        if (isActive) setState({ service, hasOrders, isLoading: false, isNotFound });
      } catch (cause) {
        const { status } = cause as FormApiError;
        const isNotFound = status === 403 || status === 404;
        if (isActive) setState({ service: null, hasOrders: false, isLoading: false, isNotFound });
      }
    }

    void load(token);
    return () => {
      isActive = false;
    };
  }, [attempt, serviceId, token, userId]);

  const retry = useCallback((): void => {
    setState((current) => ({ ...current, isLoading: true }));
    setAttempt((current) => current + 1);
  }, []);

  return { ...state, retry };
}
