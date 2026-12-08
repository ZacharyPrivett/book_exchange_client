/** Ratings are 0.0-10.0 with one decimal place (see BookExchange.Api CreateReviewDto). */
export const formatRating = (rating: number): string => `${rating.toFixed(1)} / 10`;
