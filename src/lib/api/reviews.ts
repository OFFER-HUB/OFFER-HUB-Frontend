import { API_URL } from "@/config/api";
import { ROLE_LABEL } from "@/constants/glossary";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import type {
  ApiOrderReviews,
  ApiReview,
  OrderReview,
  ReviewResponse,
  SubmitReviewPayload,
} from "@/types/review.types";

type ReviewApiError = Error & { status?: number };

function createReviewError(message: string, status?: number): ReviewApiError {
  const error = new Error(message) as ReviewApiError;
  error.status = status;
  return error;
}

function unwrap<T>(json: unknown): T | null {
  if (!json || typeof json !== "object") return null;
  return ("data" in json ? json.data : json) as T | null;
}

function toOrderReview(review: ApiReview): OrderReview {
  const clientWrote = review.direction === "CLIENT_TO_FREELANCER";
  return {
    id: review.id,
    orderId: review.orderId,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    reviewerId: review.reviewerId,
    reviewerName: getMarketplaceUserDisplayName(review.reviewer, clientWrote ? ROLE_LABEL.buyer : ROLE_LABEL.seller),
    revieweeId: review.revieweeId,
    revieweeName: getMarketplaceUserDisplayName(review.reviewee, clientWrote ? ROLE_LABEL.seller : ROLE_LABEL.buyer),
    response: review.response ? { content: review.response, createdAt: review.respondedAt ?? review.createdAt } : null,
  };
}

/**
 * The client's review of the order, or null when there is none the caller may see. To the freelancer
 * it stays hidden until it is published.
 */
export async function getOrderReview(token: string, orderId: string): Promise<OrderReview | null> {
  const response = await fetch(`${API_URL}/reviews/order/${orderId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    let message = "Failed to load review";

    try {
      const error = await response.json();
      message = error.error?.message || error.message || message;
    } catch {
      // Ignore parse failures
    }

    throw createReviewError(message, response.status);
  }

  const reviews = unwrap<ApiOrderReviews>(await response.json());
  const fromClient = [reviews?.mine, reviews?.theirs].find((r) => r?.direction === "CLIENT_TO_FREELANCER");
  return fromClient ? toOrderReview(fromClient) : null;
}

export async function submitOrderReview(
  token: string,
  payload: SubmitReviewPayload
): Promise<OrderReview> {
  const response = await fetch(`${API_URL}/reviews`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let message = "Failed to submit review";

    try {
      const error = await response.json();
      message = error.error?.message || error.message || message;
    } catch {
      // Ignore parse failures
    }

    throw createReviewError(message, response.status);
  }

  const review = unwrap<ApiReview>(await response.json());

  if (!review) {
    throw createReviewError("Review response was empty");
  }

  return toOrderReview(review);
}

export async function submitReviewResponse(
  token: string,
  reviewId: string,
  content: string
): Promise<ReviewResponse> {
  const response = await fetch(`${API_URL}/reviews/${reviewId}/response`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ response: content }),
  });

  if (!response.ok) {
    let message = "Failed to submit response";

    try {
      const error = await response.json();
      message = error.error?.message || error.message || message;
    } catch {
      // Ignore parse failures
    }

    throw createReviewError(message, response.status);
  }

  const review = unwrap<ApiReview>(await response.json());
  return { content: review?.response ?? content, createdAt: review?.respondedAt ?? new Date().toISOString() };
}
