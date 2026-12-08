import { describe, expect, it } from 'vitest';
import { calculateStarRating } from '../../src/domain/progression/starRating';

describe('calculateStarRating', () => {
  it.each([
    [0, 3],
    [1, 2],
    [2, 2],
    [3, 1],
    [10, 1],
  ])('com %i erros dá %i estrelas', (mistakeCount, expectedStars) => {
    expect(calculateStarRating(mistakeCount)).toBe(expectedStars);
  });
});
