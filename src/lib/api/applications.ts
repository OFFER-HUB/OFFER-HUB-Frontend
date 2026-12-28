import { API_URL } from "@/config/api";
import type { Application, ApplicationApiError, ApplicationStatus, ChooseApplicationResult, CreateApplicationPayload, UpdateApplicationStatusPayload, ApplicationFilters } from '@/types/application.types';

const API_BASE_URL = API_URL;

/**
 * Freelancer: Aplicar a una oferta
 */
export async function applyToOffer(
  token: string,
  offerId: string,
  payload: CreateApplicationPayload
): Promise<Application> {
  const response = await fetch(`${API_BASE_URL}/applications/offers/${offerId}`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to send your proposal');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Freelancer: Obtener mis aplicaciones
 */
export async function getMyApplications(
  token: string,
  filters?: ApplicationFilters
): Promise<Application[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append('status', filters.status);
  if (filters?.limit) params.append('limit', filters.limit.toString());
  if (filters?.cursor) params.append('cursor', filters.cursor);

  const response = await fetch(`${API_BASE_URL}/applications/my?${params}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to fetch proposals');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Cliente: Obtener aplicantes de una oferta
 */
export async function getOfferApplications(
  token: string,
  offerId: string,
  filters?: ApplicationFilters
): Promise<Application[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append('status', filters.status);
  if (filters?.limit) params.append('limit', filters.limit.toString());
  if (filters?.cursor) params.append('cursor', filters.cursor);

  const response = await fetch(`${API_BASE_URL}/applications/offers/${offerId}?${params}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to fetch proposals');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Client: choose a proposal. Creates its unpaid order and puts the others on
 * hold. Send the same key when retrying: the API answers with the same order.
 * POST /applications/:id/choose
 */
export async function chooseApplication(
  token: string,
  applicationId: string,
  idempotencyKey: string
): Promise<ChooseApplicationResult> {
  const response = await fetch(`${API_BASE_URL}/applications/${applicationId}/choose`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Idempotency-Key': idempotencyKey,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error: ApplicationApiError = new Error(body?.error?.message || 'Failed to choose the proposal');
    error.code = body?.error?.code;
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  return data.data;
}

/**
 * Client: put a proposal on the shortlist, or take it off.
 * PATCH /applications/:id/shortlist
 */
export async function shortlistApplication(
  token: string,
  applicationId: string,
  shortlisted: boolean
): Promise<{ id: string; status: ApplicationStatus }> {
  const response = await fetch(`${API_BASE_URL}/applications/${applicationId}/shortlist`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ shortlisted }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error: ApplicationApiError = new Error(body?.error?.message || 'Failed to update the shortlist');
    error.code = body?.error?.code;
    error.status = response.status;
    throw error;
  }

  const data = await response.json();
  return data.data;
}

/**
 * Client: decline a proposal
 */
export async function updateApplicationStatus(
  token: string,
  applicationId: string,
  payload: UpdateApplicationStatusPayload
): Promise<Application> {
  const response = await fetch(`${API_BASE_URL}/applications/${applicationId}/status`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to update proposal status');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Freelancer: Retirar aplicación
 */
export async function withdrawApplication(
  token: string,
  applicationId: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/applications/${applicationId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to withdraw proposal');
  }
}

/**
 * Obtener detalles de aplicación
 */
export async function getApplicationById(
  token: string,
  applicationId: string
): Promise<Application> {
  const response = await fetch(`${API_BASE_URL}/applications/${applicationId}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to fetch proposal');
  }

  const data = await response.json();
  return data.data;
}
