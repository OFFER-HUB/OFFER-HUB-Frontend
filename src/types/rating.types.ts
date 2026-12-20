export interface RatingStats {
  averageRating: number;
  totalRatings: number;
  ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number>;
}
