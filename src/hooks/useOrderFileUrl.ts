"use client";

import { useCallback } from "react";
import { getDeliveryDownload } from "@/lib/api/deliveries";
import { useOrderAttachmentUrl } from "@/hooks/useOrderAttachmentUrl";
import type { OrderFile } from "@/lib/orders/files";
import { useAuthStore } from "@/stores/auth-store";
import type { DeliveryApiError } from "@/types/delivery.types";

const ERROR_TEXT: Record<string, string> = {
  FINAL_LOCKED: "This file unlocks when the payment is released.",
  FINAL_HASH_MISMATCH: "This file no longer matches the one that was delivered, so it can't be downloaded. Contact support.",
};

/** Message for a file that could not be opened. */
export function fileErrorText(error: unknown): string {
  return ERROR_TEXT[(error as DeliveryApiError).code ?? ""] ?? "We couldn't open this file. Try again.";
}

/**
 * Gives a link to a file of the order. Links last ten minutes, so ask on
 * click. Null while the API still checks a final package.
 */
export function useOrderFileUrl(orderId: string): (file: OrderFile) => Promise<string | null> {
  const token = useAuthStore((state) => state.token);
  const { resolveUrl } = useOrderAttachmentUrl(token, orderId);

  return useCallback(
    async ({ source }: OrderFile): Promise<string | null> => {
      if (source.type === "attachment") return resolveUrl(source.attachment, { fresh: true });
      if (!token) throw new Error("Not signed in");
      const answer = await getDeliveryDownload(token, orderId, source.delivery.id, source.item.id);
      return "url" in answer ? answer.url : null;
    },
    [token, orderId, resolveUrl]
  );
}
