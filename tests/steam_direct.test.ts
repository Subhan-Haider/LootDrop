import { describe, it, expect } from 'vitest';
import { fetchSteamPromotions } from '@/lib/providers/steam';
import { deduplicateGames } from '@/lib/deduplicate';
import { GameItem } from '@/types/game';

describe('Steam Provider & Direct Giveaway Detection', () => {
  it('correctly filters giveaways and excludes paid or expired games and F2P DLCs', async () => {
    const { giveaways, deals } = await fetchSteamPromotions();
    expect(Array.isArray(giveaways)).toBe(true);
    expect(Array.isArray(deals)).toBe(true);

    giveaways.forEach(g => {
      expect(['Steam', 'Other']).toContain(g.storeName);
      expect(g.isGiveaway).toBe(true);
      expect(g.currentPrice).toBe(0);
    });

    // Hexologic's promotion on Steam ended ($4.99) - verify it is excluded from giveaways
    const hexologic = giveaways.find(g => g.title.toLowerCase().includes('hexologic'));
    expect(hexologic).toBeUndefined();

    // Asleep: Act 1 promotion ended ($9.99) - verify it is excluded from giveaways once expired
    const asleep = giveaways.find(g => g.title.toLowerCase().includes('asleep'));
    expect(asleep).toBeUndefined();

    // Always-free DLCs / F2P starter packs without a positive base price must NOT be shown as limited-time giveaways
    const twoPoint = giveaways.find(g => g.title.toLowerCase().includes('two point hospital'));
    expect(twoPoint).toBeUndefined();

    const daveTheDiver = giveaways.find(g => g.title.toLowerCase().includes('dave the diver'));
    expect(daveTheDiver).toBeUndefined();

    const threeOnThree = giveaways.find(g => g.title.toLowerCase().includes('3on3 freestyle'));
    expect(threeOnThree).toBeUndefined();

    const vRising = giveaways.find(g => g.title.toLowerCase().includes('v rising'));
    expect(vRising).toBeUndefined();
  }, 15000);

  it('deduplicates direct Steam search results with GamerPower giveaway retaining end date', () => {
    const steamSearchItem: GameItem = {
      id: 'steam-free-1583850',
      title: 'Asleep: Act 1',
      imageUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1583850/header.jpg',
      storeName: 'Steam',
      storeUrl: 'https://store.steampowered.com/app/1583850/',
      gameType: 'giveaway',
      originalPrice: 9.99,
      currentPrice: 0,
      currency: 'USD',
      discountPercent: 100,
      promotionStart: null,
      promotionEnd: null,
      historicalLow: 0,
      historicalLowCurrency: 'USD',
      isGiveaway: true,
      isFreeToPlay: false,
      isUpcoming: false,
      isEndingSoon: false,
      lastUpdated: new Date().toISOString(),
      source: 'steam',
      score: 100,
    };

    const gpItem: GameItem = {
      id: 'steam-gp-3836',
      title: 'Asleep: Act 1',
      imageUrl: 'https://www.gamerpower.com/offers/1b/6ae4ceb2e38bb.jpg',
      storeName: 'Steam',
      storeUrl: 'https://store.steampowered.com/app/1583850/Asleep_Act_1/',
      gameType: 'giveaway',
      originalPrice: 9.99,
      currentPrice: 0,
      currency: 'USD',
      discountPercent: 100,
      promotionStart: '2026-10-30T13:06:58.000Z',
      promotionEnd: '2026-11-02T23:59:00.000Z',
      historicalLow: 0,
      historicalLowCurrency: 'USD',
      isGiveaway: true,
      isFreeToPlay: false,
      isUpcoming: false,
      isEndingSoon: true,
      lastUpdated: new Date().toISOString(),
      source: 'steam',
      score: 100,
    };

    const merged = deduplicateGames([steamSearchItem, gpItem]);
    expect(merged.length).toBe(1);
    expect(merged[0].storeName).toBe('Steam');
    expect(merged[0].promotionEnd).toBe('2026-11-02T23:59:00.000Z');
    expect(merged[0].isGiveaway).toBe(true);
  });
});

