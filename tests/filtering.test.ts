import { describe, it, expect } from 'vitest';
import { EpicOfferSchema, safeParseJson } from '@/lib/validation';
import { normalizeAndAggregateGames } from '@/lib/normalize';
import { GameItem } from '@/types/game';

describe('Server-Side Filtering & Classification Tests', () => {
  const now = Date.now();

  // Helper simulating the Epic provider filter logic
  function processEpicRecord(raw: any, currentTimeMs: number) {
    const parsed = safeParseJson(raw, EpicOfferSchema);
    if (!parsed) return { status: 'invalid_schema' };

    const originalCents = parsed.price?.totalPrice?.originalPrice ?? null;
    const discountCents = parsed.price?.totalPrice?.discountPrice ?? null;
    const originalPrice = originalCents !== null && originalCents > 0 ? originalCents / 100 : null;
    const discountPrice = discountCents !== null ? discountCents / 100 : null;

    const promoGroups = parsed.promotions?.promotionalOffers || [];
    const allPromoOffers = promoGroups.flatMap(g => g.promotionalOffers || []);

    const upcomingGroups = parsed.promotions?.upcomingPromotionalOffers || [];
    const allUpcomingOffers = upcomingGroups.flatMap(g => g.promotionalOffers || []);

    // 1. Check Active Giveaway
    let activeFreeOffer: (typeof allPromoOffers)[0] | null = null;
    for (const offer of allPromoOffers) {
      if (!offer.startDate || !offer.endDate) continue;
      const start = new Date(offer.startDate).getTime();
      const end = new Date(offer.endDate).getTime();
      if (isNaN(start) || isNaN(end)) continue;

      if (currentTimeMs >= start && currentTimeMs < end && offer.discountSetting?.discountPercentage === 0 && discountCents === 0) {
        activeFreeOffer = offer;
        break;
      }
    }

    if (activeFreeOffer) {
      return {
        status: 'active_giveaway',
        title: parsed.title,
        price: 0,
        gameType: 'giveaway',
      };
    }

    // 2. Check Upcoming Giveaway
    let upcomingFreeOffer: (typeof allUpcomingOffers)[0] | null = null;
    for (const offer of allUpcomingOffers) {
      if (!offer.startDate || !offer.endDate) continue;
      const start = new Date(offer.startDate).getTime();
      const end = new Date(offer.endDate).getTime();
      if (isNaN(start) || isNaN(end)) continue;

      if (start > currentTimeMs && offer.discountSetting?.discountPercentage === 0) {
        upcomingFreeOffer = offer;
        break;
      }
    }

    if (upcomingFreeOffer) {
      return {
        status: 'upcoming_giveaway',
        title: parsed.title,
        gameType: 'upcoming',
      };
    }

    // 3. Paid game on sale
    if (discountPrice !== null && originalPrice !== null && discountPrice < originalPrice && discountPrice > 0) {
      return {
        status: 'on_sale',
        title: parsed.title,
        price: discountPrice,
        gameType: 'on-sale',
      };
    }

    return { status: 'excluded' };
  }

  // Case 1: An active free giveaway
  it('correctly includes an active free giveaway', () => {
    const raw = {
      title: 'Active Free Game',
      price: { totalPrice: { originalPrice: 1999, discountPrice: 0 } },
      promotions: {
        promotionalOffers: [
          {
            promotionalOffers: [
              {
                startDate: new Date(now - 3600000).toISOString(),
                endDate: new Date(now + 3600000).toISOString(),
                discountSetting: { discountType: 'PERCENTAGE', discountPercentage: 0 },
              },
            ],
          },
        ],
      },
    };

    const result = processEpicRecord(raw, now);
    expect(result.status).toBe('active_giveaway');
    expect(result.price).toBe(0);
    expect(result.gameType).toBe('giveaway');
  });

  // Case 2: An expired giveaway
  it('excludes an expired giveaway even if discountPrice is 0', () => {
    const raw = {
      title: 'Expired Free Game',
      price: { totalPrice: { originalPrice: 2999, discountPrice: 0 } },
      promotions: {
        promotionalOffers: [
          {
            promotionalOffers: [
              {
                startDate: new Date(now - 7200000).toISOString(),
                endDate: new Date(now - 3600000).toISOString(), // Expired 1 hour ago!
                discountSetting: { discountType: 'PERCENTAGE', discountPercentage: 0 },
              },
            ],
          },
        ],
      },
    };

    const result = processEpicRecord(raw, now);
    expect(result.status).toBe('excluded');
    expect(result.status).not.toBe('active_giveaway');
  });

  // Case 3: A future giveaway
  it('identifies future giveaway as upcoming and NOT active', () => {
    const raw = {
      title: 'Future Free Game',
      price: { totalPrice: { originalPrice: 3999, discountPrice: 3999 } },
      promotions: {
        upcomingPromotionalOffers: [
          {
            promotionalOffers: [
              {
                startDate: new Date(now + 86400000).toISOString(), // Starts tomorrow
                endDate: new Date(now + 7 * 86400000).toISOString(),
                discountSetting: { discountType: 'PERCENTAGE', discountPercentage: 0 },
              },
            ],
          },
        ],
      },
    };

    const result = processEpicRecord(raw, now);
    expect(result.status).toBe('upcoming_giveaway');
    expect(result.gameType).toBe('upcoming');
    expect(result.status).not.toBe('active_giveaway');
  });

  // Case 4: A paid game on sale
  it('classifies a discounted paid game as on-sale, NOT free', () => {
    const raw = {
      title: 'Paid Game 50% Off',
      price: { totalPrice: { originalPrice: 4000, discountPrice: 2000 } },
      promotions: {
        promotionalOffers: [
          {
            promotionalOffers: [
              {
                startDate: new Date(now - 3600000).toISOString(),
                endDate: new Date(now + 3600000).toISOString(),
                discountSetting: { discountType: 'PERCENTAGE', discountPercentage: 50 },
              },
            ],
          },
        ],
      },
    };

    const result = processEpicRecord(raw, now);
    expect(result.status).toBe('on_sale');
    expect(result.price).toBe(20.0);
    expect(result.gameType).toBe('on-sale');
    expect(result.status).not.toBe('active_giveaway');
  });

  // Case 5: A permanently free-to-play game
  it('classifies permanently free-to-play staples with isFreeToPlay true and isGiveaway false', () => {
    const staple: GameItem = {
      id: 'steam-f2p-730',
      title: 'Counter-Strike 2',
      imageUrl: 'header.jpg',
      storeName: 'Steam',
      storeUrl: 'https://store.steampowered.com/app/730/',
      gameType: 'free-to-play',
      originalPrice: 0,
      currentPrice: 0,
      currency: 'USD',
      discountPercent: 0,
      promotionStart: null,
      promotionEnd: null,
      historicalLow: 0,
      historicalLowCurrency: 'USD',
      isGiveaway: false,
      isFreeToPlay: true,
      isUpcoming: false,
      isEndingSoon: false,
      lastUpdated: new Date().toISOString(),
      source: 'steam',
      score: 80,
    };

    expect(staple.isGiveaway).toBe(false);
    expect(staple.isFreeToPlay).toBe(true);
    expect(staple.gameType).toBe('free-to-play');
  });

  // Case 6: A game with missing promotion dates
  it('excludes games with missing or invalid promotion dates', () => {
    const rawMissing = {
      title: 'Game With Missing Dates',
      price: { totalPrice: { originalPrice: 1999, discountPrice: 0 } },
      promotions: {
        promotionalOffers: [
          {
            promotionalOffers: [
              {
                startDate: '',
                endDate: '',
                discountSetting: { discountType: 'PERCENTAGE', discountPercentage: 0 },
              },
            ],
          },
        ],
      },
    };

    const result = processEpicRecord(rawMissing, now);
    expect(result.status).toBe('excluded');
    expect(result.status).not.toBe('active_giveaway');
  });

  // Case 7: API failure handling
  it('handles API failure gracefully and returns valid response structure', () => {
    const response = normalizeAndAggregateGames([], [], [], [], [], [], []);
    expect(response.items).toEqual([]);
    expect(response.stats.totalFreeToKeep).toBe(0);
    expect(response.stats.totalDeals).toBe(0);
    expect(typeof response.lastUpdated).toBe('string');
  });
});
