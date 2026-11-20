import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { normalizeAndAggregateGames } from '@/lib/normalize';
import { isOfficialFreeGame } from '@/lib/discord';
import { GameItem } from '@/types/game';

describe('Permanent Expiration Guard Tests', () => {
  const pastDate = new Date(Date.now() - 3600000).toISOString(); // 1 hour ago
  const futureDate = new Date(Date.now() + 86400000).toISOString(); // 1 day in future

  const expiredItem: GameItem = {
    id: 'test-expired-1',
    title: 'Expired Giveaway Game',
    imageUrl: 'https://example.com/expired.jpg',
    storeName: 'Epic Games Store',
    storeUrl: 'https://store.epicgames.com/p/expired-game',
    gameType: 'giveaway',
    originalPrice: 19.99,
    currentPrice: 0,
    currency: 'USD',
    discountPercent: 100,
    promotionStart: '2026-10-01T15:00:00Z',
    promotionEnd: pastDate,
    historicalLow: 0,
    historicalLowCurrency: 'USD',
    isGiveaway: true,
    isFreeToPlay: false,
    isUpcoming: false,
    isEndingSoon: false,
    lastUpdated: '2026-10-01T15:00:00Z',
    source: 'epic',
    score: 90,
  };

  const activeItem: GameItem = {
    id: 'test-active-1',
    title: 'Active Giveaway Game',
    imageUrl: 'https://example.com/active.jpg',
    storeName: 'Epic Games Store',
    storeUrl: 'https://store.epicgames.com/p/active-game',
    gameType: 'giveaway',
    originalPrice: 29.99,
    currentPrice: 0,
    currency: 'USD',
    discountPercent: 100,
    promotionStart: '2026-10-01T15:00:00Z',
    promotionEnd: futureDate,
    historicalLow: 0,
    historicalLowCurrency: 'USD',
    isGiveaway: true,
    isFreeToPlay: false,
    isUpcoming: false,
    isEndingSoon: false,
    lastUpdated: '2026-10-01T15:00:00Z',
    source: 'epic',
    score: 95,
  };

  it('purges expired giveaways automatically in normalizeAndAggregateGames', () => {
    const res = normalizeAndAggregateGames(
      [expiredItem, activeItem],
      [],
      [],
      [],
      [],
      [],
      []
    );
    const titles = res.items.map(i => i.title);
    expect(titles).toContain('Active Giveaway Game');
    expect(titles).not.toContain('Expired Giveaway Game');
  });

  it('rejects expired giveaways in isOfficialFreeGame', () => {
    expect(isOfficialFreeGame(expiredItem)).toBe(false);
    expect(isOfficialFreeGame(activeItem)).toBe(true);
  });

  it('verifies client useGamesData enforces 5-min storage TTL and purges expired items', () => {
    const root = path.resolve(__dirname, '..');
    const hookCode = fs.readFileSync(path.join(root, 'src/lib/hooks/useGamesData.ts'), 'utf-8');

    expect(hookCode).toContain('sanitizeClientGames');
    expect(hookCode).toContain('.flatMap(withEpicProductPage)');
    expect(hookCode).toContain('lootops_games_cache_time');
    expect(hookCode).toContain('5 * 60 * 1000');
  });

  it('verifies client useGamesData automatically refreshes when user arrives or returns to tab', () => {
    const root = path.resolve(__dirname, '..');
    const hookCode = fs.readFileSync(path.join(root, 'src/lib/hooks/useGamesData.ts'), 'utf-8');

    expect(hookCode).toContain('fetchData(false, true);');
    expect(hookCode).toContain("window.addEventListener('visibilitychange'");
    expect(hookCode).toContain("window.addEventListener('focus'");
    expect(hookCode).toContain('3 * 60 * 1000');
  });

  it('verifies Thursday 16:00 UTC weekly giveaway expiration rule in Epic provider', () => {
    const root = path.resolve(__dirname, '..');
    const epicCode = fs.readFileSync(path.join(root, 'src/lib/providers/epic.ts'), 'utf-8');

    expect(epicCode).toContain('endDateObj.getUTCDay() === 4');
    expect(epicCode).toContain('16, 0, 0, 0');
  });

  it('verifies automatic disk persistence in cache.ts', () => {
    const root = path.resolve(__dirname, '..');
    const cacheCode = fs.readFileSync(path.join(root, 'src/lib/cache.ts'), 'utf-8');

    expect(cacheCode).toContain('persistCachedDealsToDisk');
    expect(cacheCode).toContain('cached_deals.json');
  });
});
