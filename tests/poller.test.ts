import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  runServerDealCycle,
  startServerBackgroundPoller,
  stopServerBackgroundPoller,
} from '../src/lib/poller';
import * as cacheModule from '../src/lib/cache';

describe('Server Background Deal Poller', () => {
  beforeEach(() => {
    stopServerBackgroundPoller();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    stopServerBackgroundPoller();
  });

  it('executes a deal cycle refreshing games data', async () => {
    const mockData = {
      items: [
        {
          id: 'test-game',
          title: 'Test Free Game',
          imageUrl: 'https://example.com/cover.jpg',
          storeName: 'Epic Games Store',
          storeUrl: 'https://example.com',
          gameType: 'giveaway' as const,
          originalPrice: 19.99,
          currentPrice: 0,
          currency: 'USD',
          discountPercent: 100,
          promotionStart: '2026-10-31T00:00:00Z',
          promotionEnd: '2026-11-05T00:00:00Z',
          historicalLow: 0,
          historicalLowCurrency: 'USD',
          isGiveaway: true,
          isFreeToPlay: false,
          isUpcoming: false,
          isEndingSoon: false,
          lastUpdated: '2026-10-31T00:00:00Z',
          source: 'epic' as const,
          score: 90,
        },
      ],
      stats: {
        totalFreeToKeep: 1,
        totalUpcoming: 0,
        totalFreeToPlay: 0,
        totalDeals: 0,
        totalEndingSoon: 0,
        maxDiscount: 100,
      },
      lastUpdated: '2026-10-31T00:00:00Z',
    };

    const spy = vi
      .spyOn(cacheModule, 'getAggregatedGamesData')
      .mockResolvedValue(mockData as any);

    await runServerDealCycle();

    expect(spy).toHaveBeenCalledWith(true);
  });

  it('starts and stops server background poller cleanly', () => {
    expect(() => startServerBackgroundPoller()).not.toThrow();
    // Second call should be a no-op due to singleton protection
    expect(() => startServerBackgroundPoller()).not.toThrow();
    expect(() => stopServerBackgroundPoller()).not.toThrow();
  });
});

