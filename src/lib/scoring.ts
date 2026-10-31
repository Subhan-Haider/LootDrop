export interface ScoringInputs {
  isGiveaway: boolean;
  isHistoricalLow: boolean;
  discountPercent: number | null;
  currentPrice: number | null;
  isEndingSoon: boolean;
  dealRating?: number | null;
}

/**
 * Computes deterministic deal ranking score (0-100)
 * Following the specification in Section 10
 */
export function calculateDealScore(inputs: ScoringInputs): number {
  if (inputs.isGiveaway) {
    return 100;
  }

  let score = 0;

  // 1. Base from CheapShark dealRating if present (scale 0-10 to 0-40)
  if (inputs.dealRating && inputs.dealRating > 0) {
    score += Math.min(40, inputs.dealRating * 4);
  } else {
    score += 20; // Default baseline for valid sale
  }

  // 2. Verified all-time low bonus: +30
  if (inputs.isHistoricalLow) {
    score += 30;
  }

  // 3. Discount percentage bonuses
  const discount = inputs.discountPercent ?? 0;
  if (discount >= 75) {
    score += 25;
  } else if (discount >= 50) {
    score += 15;
  } else if (discount >= 25) {
    score += 5;
  }

  // 4. Promotions ending soon bonus: +10
  if (inputs.isEndingSoon) {
    score += 10;
  }

  // Clamp the final score to a range of 0-100
  return Math.min(100, Math.max(0, Math.round(score)));
}
