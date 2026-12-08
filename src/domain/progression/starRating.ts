export type StarRating = 1 | 2 | 3;

const maximumMistakesForTwoStars = 2;

export function calculateStarRating(mistakeCount: number): StarRating {
  if (mistakeCount === 0) {
    return 3;
  }
  if (mistakeCount <= maximumMistakesForTwoStars) {
    return 2;
  }
  return 1;
}
