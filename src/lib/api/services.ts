import { API_URL } from "@/config/api";
import { ROLE_LABEL } from "@/constants/glossary";
import { toFormApiError } from "@/lib/api/form-error";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import type { Order } from "@/types/order.types";
import type {
  CreateServicePayload,
  Service,
  ServiceCategory,
  ServiceOrder,
  ServiceStatus,
  UpdateServicePayload,
} from "@/types/service.types";

const API_BASE_URL = API_URL;

export type { CreateServicePayload, Service, ServiceCategory, ServiceStatus, UpdateServicePayload };

export interface UpdateServiceStatusPayload {
  status: ServiceStatus;
}

/**
 * Create a new service
 */
export async function createService(
  token: string,
  payload: CreateServicePayload
): Promise<Service> {
  const response = await fetch(`${API_BASE_URL}/services`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await toFormApiError(response, 'Failed to create service');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Get all services for the current user
 */
export async function getMyServices(token: string): Promise<Service[]> {
  const response = await fetch(`${API_BASE_URL}/services`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to fetch services');
  }

  const responseData = await response.json();

  // Backend uses ResponseInterceptor which wraps all responses with { data: T, meta: {...} }
  return responseData.data;
}

/**
 * Get a single service by ID
 */
export async function getServiceById(
  token: string,
  serviceId: string
): Promise<Service> {
  const response = await fetch(`${API_BASE_URL}/services/${serviceId}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw await toFormApiError(response, 'Failed to fetch service');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Update a service
 */
export async function updateService(
  token: string,
  serviceId: string,
  payload: UpdateServicePayload
): Promise<Service> {
  const response = await fetch(`${API_BASE_URL}/services/${serviceId}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await toFormApiError(response, 'Failed to update service');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Update service status
 */
export async function updateServiceStatus(
  token: string,
  serviceId: string,
  payload: UpdateServiceStatusPayload
): Promise<Service> {
  const response = await fetch(`${API_BASE_URL}/services/${serviceId}/status`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to update service status');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Delete a service
 */
export async function deleteService(
  token: string,
  serviceId: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/services/${serviceId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to delete service');
  }
}

function toServiceOrder(order: Order): ServiceOrder {
  return {
    id: order.id,
    status: order.status,
    late: order.late,
    claimable: order.claimable,
    clientId: order.buyerId,
    clientName: getMarketplaceUserDisplayName(order.buyer, ROLE_LABEL.buyer),
    price: order.amount,
    orderedAt: order.createdAt,
  };
}

/**
 * Get orders for a service. The API sends plain orders.
 */
export async function getServiceOrders(
  token: string,
  serviceId: string
): Promise<ServiceOrder[]> {
  const response = await fetch(`${API_BASE_URL}/services/${serviceId}/orders`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to fetch service orders');
  }

  const data = await response.json();
  return (data.data as Order[]).map(toServiceOrder);
}
