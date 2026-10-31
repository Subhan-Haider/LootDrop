import { describe, it, expect } from 'vitest';
import { calculateDealScore } from '@/lib/scoring';

describe('Deterministic Deal Scoring', () => {
  it('assigns base 100 score to free-to-keep giveaways', () => {
    const score = calculateDealScore({
      isGiveaway: true,
      isHistoricalLow: true,
      discountPercent: 100,
      currentPrice: 0,
      isEndingSoon: false,
    });
    expect(score).toBe(100);
  });

  it('awards +30 bonus for verified historical all-time low', () => {
    const withLow = calculateDealScore({
      isGiveaway: false,
      isHistoricalLow: true,
      discountPercent: 50,
      currentPrice: 19.99,
      isEndingSoon: false,
    });
    const withoutLow = calculateDealScore({
      isGiveaway: false,
      isHistoricalLow: false,
      discountPercent: 50,
      currentPrice: 19.99,
      isEndingSoon: false,
    });
    expect(withLow - withoutLow).toBe(30);
  });

  it('clamps deal scores between 0 and 100', () => {
    const maxScore = calculateDealScore({
      isGiveaway: false,
      isHistoricalLow: true,
      discountPercent: 95,
      currentPrice: 2.99,
      isEndingSoon: true,
      dealRating: 10,
    });
    expect(maxScore).toBeLessThanOrEqual(100);
    expect(maxScore).toBeGreaterThanOrEqual(0);
  });
});
