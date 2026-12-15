"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { EvidenceUploadItem } from "@/components/disputes/EvidenceItem";
import { listOrders, openDispute } from "@/lib/api/orders";
import { validateDisputeForm } from "@/lib/disputes/helpers";
import { toApiDisputeReason } from "@/lib/disputes/map-dispute";
import { useAuthStore } from "@/stores/auth-store";
import { useModeStore, type UserMode } from "@/stores/mode-store";
import type { DisputeReason } from "@/types/dispute.types";
import type { Order } from "@/types/order.types";

interface UseDisputeFormOptions {
  /** `openedBy` the API expects for the current side of the dispute. */
  openedBy: "BUYER" | "SELLER";
  /** Which of the current user's orders are eligible to be disputed. */
  orderRole: "buyer" | "seller";
  /** Query params that can preselect an order, in priority order (`orderId` first). */
  orderParamKeys: string[];
  /** Route pushed after the dispute is created. */
  redirectTo: string;
  /** Mode the app shell should display while this form is open. */
  mode: UserMode;
}

export interface UseDisputeFormResult {
  token: string | null;
  eligibleOrders: Order[];
  ordersLoading: boolean;
  orderId: string;
  setOrderId: (id: string) => void;
  reason: DisputeReason | "";
  setReason: (reason: DisputeReason) => void;
  description: string;
  setDescription: (description: string) => void;
  evidenceItems: EvidenceUploadItem[];
  setEvidenceItems: (items: EvidenceUploadItem[]) => void;
  hasPendingEvidence: boolean;
  errors: Record<string, string>;
  isSubmitting: boolean;
  submit: (event: React.FormEvent) => Promise<void>;
}

/**
 * Loads the orders a user can still dispute and submits the dispute itself.
 *
 * Shared by `/app/disputes/new` (client) and `/app/freelancer/disputes/new`
 * (freelancer); they only differ in which side of the order they are on.
 */
export function useDisputeForm({
  openedBy,
  orderRole,
  orderParamKeys,
  redirectTo,
  mode,
}: UseDisputeFormOptions): UseDisputeFormResult {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setMode = useModeStore((state) => state.setMode);
  const token = useAuthStore((state) => state.token);
  const userId = useAuthStore((state) => state.user?.id);

  const [eligibleOrders, setEligibleOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderId, setOrderId] = useState("");
  const [reason, setReason] = useState<DisputeReason | "">("");
  const [description, setDescription] = useState("");
  const [evidenceItems, setEvidenceItems] = useState<EvidenceUploadItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const hasPendingEvidence = useMemo(
    () =>
      evidenceItems.some(
        (item) => item.status === "uploading" || item.status === "queued"
      ),
    [evidenceItems]
  );

  const preselectedOrderId = useMemo(() => {
    for (const key of orderParamKeys) {
      const value = searchParams.get(key);
      if (value) return value;
    }
    return "";
  }, [orderParamKeys, searchParams]);

  useEffect(() => {
    setMode(mode);
  }, [setMode, mode]);

  useEffect(() => {
    if (preselectedOrderId) setOrderId(preselectedOrderId);
  }, [preselectedOrderId]);

  useEffect(() => {
    if (!token || !userId) {
      setOrdersLoading(false);
      return;
    }

    let cancelled = false;

    async function loadOrders(): Promise<void> {
      setOrdersLoading(true);
      try {
        const orders = await listOrders(token!, userId!, {
          role: orderRole,
          status: "IN_PROGRESS",
        });
        if (!cancelled) setEligibleOrders(orders);
      } catch {
        if (!cancelled) setEligibleOrders([]);
      } finally {
        if (!cancelled) setOrdersLoading(false);
      }
    }

    void loadOrders();

    return () => {
      cancelled = true;
    };
  }, [token, userId, orderRole]);

  const submit = useCallback(
    async (event: React.FormEvent): Promise<void> => {
      event.preventDefault();

      const nextErrors = validateDisputeForm({ orderId, reason, description });
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0 || !token || !reason) return;

      setIsSubmitting(true);
      setErrors({});

      const evidenceUrls = evidenceItems
        .filter((item) => item.status === "uploaded" && item.evidence?.url)
        .map((item) => item.evidence!.url!);

      try {
        await openDispute(token, {
          orderId,
          openedBy,
          reason: toApiDisputeReason(reason),
          evidence: evidenceUrls.length > 0 ? evidenceUrls : undefined,
        });
        router.push(redirectTo);
      } catch (err) {
        setErrors({
          submit: err instanceof Error ? err.message : "Failed to submit dispute",
        });
      } finally {
        setIsSubmitting(false);
      }
    },
    [description, evidenceItems, openedBy, orderId, reason, redirectTo, router, token]
  );

  return {
    token,
    eligibleOrders,
    ordersLoading,
    orderId,
    setOrderId,
    reason,
    setReason,
    description,
    setDescription,
    evidenceItems,
    setEvidenceItems,
    hasPendingEvidence,
    errors,
    isSubmitting,
    submit,
  };
}
