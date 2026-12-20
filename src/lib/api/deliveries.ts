import { API_URL } from "@/config/api";
import type { Delivery, DeliveryApiError, DeliveryDownload } from "@/types/delivery.types";

async function get<T>(token: string, path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const answer = await response.json().catch(() => null);
  if (!response.ok) {
    const error: DeliveryApiError = new Error(answer?.error?.message || "Request failed");
    error.code = answer?.error?.code;
    throw error;
  }
  return answer.data;
}

/** Every delivery of an order, newest first. Empty for work delivered before deliveries existed. */
export async function listOrderDeliveries(token: string, orderId: string): Promise<Delivery[]> {
  const deliveries = await get<Delivery[]>(token, `/orders/${encodeURIComponent(orderId)}/deliveries`);
  return Array.isArray(deliveries) ? deliveries : [];
}

/** A link to a final package. Valid for ten minutes, so ask for it on click. */
export async function getDeliveryDownload(
  token: string,
  orderId: string,
  deliveryId: string,
  itemId: string
): Promise<DeliveryDownload> {
  const ids = [orderId, deliveryId, itemId].map(encodeURIComponent);
  return get(token, `/orders/${ids[0]}/deliveries/${ids[1]}/items/${ids[2]}/download`);
}
