/** Ratings are 0.0-10.0 with one decimal place (see BookExchange.Api CreateReviewDto). Whole numbers drop the ".0". */
export const formatRating = (rating: number): string => {
  const rounded = Math.round(rating * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} / 10`;
};
