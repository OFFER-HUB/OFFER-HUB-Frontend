export interface ReviewResponse {
  content: string;
  createdAt: string;
}

/** A review of an order, with the names ready to show. */
export interface OrderReview {
  id: string;
  orderId: string;
  rating: number;
  comment: string;
  createdAt: string;
  reviewerId: string;
  reviewerName: string;
  revieweeId: string;
  revieweeName: string;
  response: ReviewResponse | null;
}

/** What `POST /reviews` accepts. Any other field is rejected with a 400. */
export interface SubmitReviewPayload {
  orderId: string;
  rating: number;
  comment: string;
  revieweeId: string;
}

/** Public user as the API sends it inside a review. */
export interface ApiReviewUser {
  id: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
}

/** A review as the API sends it: the answer is plain text with its date beside it. */
export interface ApiReview {
  id: string;
  orderId: string;
  reviewerId: string;
  revieweeId: string;
  direction: "CLIENT_TO_FREELANCER" | "FREELANCER_TO_CLIENT";
  rating: number;
  comment: string;
  response: string | null;
  respondedAt: string | null;
  createdAt: string;
  reviewer: ApiReviewUser | null;
  reviewee: ApiReviewUser | null;
}

/** `GET /reviews/order/:id`. `theirs` stays null while the other party's review is hidden. */
export interface ApiOrderReviews {
  mine: ApiReview | null;
  theirs: ApiReview | null;
  revealsAt: string | null;
}
