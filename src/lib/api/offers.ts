import { API_URL } from "@/config/api";
import type { OfferStatus } from "@/types/client-offer.types";

const API_BASE_URL = API_URL;

export type OfferCategory =
  | 'WEB_DEVELOPMENT'
  | 'MOBILE_DEVELOPMENT'
  | 'DESIGN'
  | 'WRITING'
  | 'MARKETING'
  | 'VIDEO'
  | 'MUSIC'
  | 'DATA'
  | 'OTHER';

export interface OfferAttachment {
  id: string;
  offerId: string;
  filename: string;
  mimeType: string;
  size: number;
  url: string;
  createdAt: string;
}

export interface Offer {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: OfferCategory;
  budget: string;
  deadline: string;
  status: OfferStatus;
  applicantsCount: number;
  /** Days to deliver, when the job has a scope. Jobs from before scopes existed have none of these four. */
  deliveryDays?: number | null;
  deliverables?: string[] | null;
  acceptanceCriteria?: { text: string }[] | null;
  revisionsIncluded?: number | null;
  attachments: OfferAttachment[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOfferPayload {
  title: string;
  description: string;
  category: OfferCategory;
  budget: string;
  deadline: string;
  deliverables: string[];
  acceptanceCriteria: { text: string }[];
  revisionsIncluded: number;
  deliveryDays: number;
}

export type UpdateOfferPayload = Partial<CreateOfferPayload>;

/** `fields` has the API's message for each field it refused, by path ("acceptanceCriteria.0.text"). */
export type OfferApiError = Error & { status?: number; fields?: Record<string, string> };

async function toOfferError(response: Response, fallback: string): Promise<OfferApiError> {
  const answer = await response.json().catch(() => null);
  const error: OfferApiError = new Error(answer?.error?.message || fallback);
  error.status = response.status;
  error.fields = answer?.error?.details?.fields;
  return error;
}

export interface UpdateOfferStatusPayload {
  status: OfferStatus;
}

export async function createOffer(
  token: string,
  payload: CreateOfferPayload
): Promise<Offer> {
  const response = await fetch(`${API_BASE_URL}/offers`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await toOfferError(response, 'Failed to create job');
  }

  const data = await response.json();
  return data.data;
}

export async function getMyOffers(token: string): Promise<Offer[]> {
  const response = await fetch(`${API_BASE_URL}/offers`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to fetch jobs');
  }

  const data = await response.json();
  return data.data;
}

export async function getOfferById(
  token: string,
  offerId: string
): Promise<Offer> {
  const response = await fetch(`${API_BASE_URL}/offers/${offerId}`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw await toOfferError(response, 'Failed to fetch job');
  }

  const data = await response.json();
  return data.data;
}

export async function updateOffer(
  token: string,
  offerId: string,
  payload: UpdateOfferPayload
): Promise<Offer> {
  const response = await fetch(`${API_BASE_URL}/offers/${offerId}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await toOfferError(response, 'Failed to update job');
  }

  const data = await response.json();
  return data.data;
}

export async function updateOfferStatus(
  token: string,
  offerId: string,
  payload: UpdateOfferStatusPayload
): Promise<Offer> {
  const response = await fetch(`${API_BASE_URL}/offers/${offerId}/status`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to update job status');
  }

  const data = await response.json();
  return data.data;
}

export async function deleteOffer(
  token: string,
  offerId: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/offers/${offerId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to delete job');
  }
}

export async function uploadAttachment(
  token: string,
  offerId: string,
  file: File
): Promise<OfferAttachment> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/offers/${offerId}/attachments`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to upload attachment');
  }

  const data = await response.json();
  return data.data;
}

export async function deleteAttachment(
  token: string,
  attachmentId: string
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/offers/attachments/${attachmentId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Failed to delete attachment');
  }
}
