import { describe, it, expect } from 'vitest';
import { deduplicateGames, getCanonicalBaseTitle, isSameStoreOffer } from '@/lib/deduplicate';
import { GameItem } from '@/types/game';

describe('Deduplication Utility', () => {
  it('deduplicates identical games on the same store, favoring lower price', () => {
    const item1: GameItem = {
      id: 'deal-1',
      title: 'Cyberpunk 2077',
      imageUrl: 'img1.jpg',
      storeName: 'Steam',
      storeUrl: 'https://store.steampowered.com/app/1091500/',
      gameType: 'on-sale',
      originalPrice: 59.99,
      currentPrice: 29.99,
      currency: 'USD',
      discountPercent: 50,
      promotionStart: null,
      promotionEnd: null,
      historicalLow: 29.99,
      historicalLowCurrency: 'USD',
      isGiveaway: false,
      isFreeToPlay: false,
      isUpcoming: false,
      isEndingSoon: false,
      lastUpdated: new Date().toISOString(),
      source: 'steam',
      score: 75,
    };

    const item2: GameItem = {
      ...item1,
      id: 'deal-2',
      currentPrice: 19.99,
      discountPercent: 67,
    };

    const result = deduplicateGames([item1, item2]);
    expect(result.length).toBe(1);
    expect(result[0].currentPrice).toBe(19.99);
  });

  it('deduplicates identical games across different stores, choosing the best deal / official store', () => {
    const otherItem: GameItem = {
      id: 'other-1',
      title: 'Frosthaven',
      imageUrl: 'img.jpg',
      storeName: 'Other',
      storeUrl: 'https://cheapshark.com/redirect?dealID=123',
      gameType: 'on-sale',
      originalPrice: 59.99,
      currentPrice: 31.59,
      currency: 'USD',
      discountPercent: 42,
      promotionStart: null,
      promotionEnd: null,
      historicalLow: 31.59,
      historicalLowCurrency: 'USD',
      isGiveaway: false,
      isFreeToPlay: false,
      isUpcoming: false,
      isEndingSoon: false,
      lastUpdated: new Date().toISOString(),
      source: 'cheapshark',
      score: 70,
    };

    const gmgItem: GameItem = {
      ...otherItem,
      id: 'gmg-1',
      storeName: 'GreenManGaming',
      storeUrl: 'https://greenmangaming.com/frosthaven',
    };

    const result = deduplicateGames([otherItem, gmgItem]);
    expect(result.length).toBe(1);
    expect(result[0].storeName).toBe('GreenManGaming');
  });

  it('prioritizes free giveaway over paid deals for the same game', () => {
    const paidDeal: GameItem = {
      id: 'paid-1',
      title: 'Sker Ritual',
      imageUrl: 'img.jpg',
      storeName: 'Steam',
      storeUrl: 'https://store.steampowered.com/app/1492070/',
      gameType: 'on-sale',
      originalPrice: 24.99,
      currentPrice: 14.99,
      currency: 'USD',
      discountPercent: 40,
      promotionStart: null,
      promotionEnd: null,
      historicalLow: 14.99,
      historicalLowCurrency: 'USD',
      isGiveaway: false,
      isFreeToPlay: false,
      isUpcoming: false,
      isEndingSoon: false,
      lastUpdated: new Date().toISOString(),
      source: 'steam',
      score: 70,
    };

    const freeGiveaway: GameItem = {
      ...paidDeal,
      id: 'free-1',
      storeName: 'Epic Games Store',
      storeUrl: 'https://store.epicgames.com/p/sker-ritual',
      gameType: 'giveaway',
      currentPrice: 0,
      discountPercent: 100,
      isGiveaway: true,
      score: 100,
    };

    const result = deduplicateGames([paidDeal, freeGiveaway]);
    expect(result.length).toBe(1);
    expect(result[0].isGiveaway).toBe(true);
    expect(result[0].currentPrice).toBe(0);
  });

  it('deduplicates giveaway pack/bundle duplicates of an active base game giveaway', () => {
    const baseGame: GameItem = {
      id: 'epic-base-1',
      title: 'Idle Champions of the Forgotten Realms',
      imageUrl: 'img1.jpg',
      storeName: 'Epic Games Store',
      storeUrl: 'https://store.epicgames.com/p/idle-champions-of-the-forgotten-realms',
      gameType: 'giveaway',
      originalPrice: 19.99,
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
      source: 'epic',
      score: 100,
    };

    const packItem: GameItem = {
      ...baseGame,
      id: 'epic-gp-3844',
      title: "Idle Champions of the Forgotten Realms: Morte's Renown Pack",
      storeName: 'Other',
      storeUrl: 'https://www.gamerpower.com/open/idle-champions',
      originalPrice: 100,
    };

    const result = deduplicateGames([packItem, baseGame]);
    expect(result.length).toBe(1);
    expect(result[0].storeName).toBe('Epic Games Store');
    expect(result[0].originalPrice).toBe(100);
  });

  it('normalizes edition, pack, and DLC titles to a canonical base title', () => {
    expect(getCanonicalBaseTitle('Idle Champions of the Forgotten Realms')).toBe(
      'idlechampionsoftheforgottenrealms'
    );
    expect(getCanonicalBaseTitle("Idle Champions of the Forgotten Realms: Morte's Renown Pack")).toBe(
      'idlechampionsoftheforgottenrealms'
    );
    expect(getCanonicalBaseTitle('Idle Champions of the Forgotten Realms (Epic Games) Giveaway')).toBe(
      'idlechampionsoftheforgottenrealms'
    );
    expect(getCanonicalBaseTitle('Hunting Simulator 3 - Classic American Hunter Pack')).toBe(
      'huntingsimulator3'
    );
    expect(getCanonicalBaseTitle('Borderlands 3: Super Deluxe Edition')).toBe(
      'borderlands3'
    );
  });

  it('identifies identical store offers via Steam AppID and Epic product slug', () => {
    const steam1: any = {
      id: 's1',
      storeUrl: 'https://store.steampowered.com/app/1091500/Cyberpunk_2077/',
    };
    const steam2: any = {
      id: 's2',
      storeUrl: 'https://store.steampowered.com/app/1091500/',
    };
    expect(isSameStoreOffer(steam1, steam2)).toBe(true);

    const epic1: any = {
      id: 'e1',
      storeUrl: 'https://store.epicgames.com/p/idle-champions-of-the-forgotten-realms',
    };
    const epic2: any = {
      id: 'e2',
      storeUrl: 'https://store.epicgames.com/p/idle-champions-of-the-forgotten-realms?utm_source=lootops',
    };
    expect(isSameStoreOffer(epic1, epic2)).toBe(true);
  });

  it('deduplicates Free-to-Play games available on multiple stores, prioritizing major official store', () => {
    const epicF2P: GameItem = {
      id: 'epic-f2p-the-sims-4',
      title: 'The Sims 4',
      imageUrl: 'img-epic.jpg',
      storeName: 'Epic Games Store',
      storeUrl: 'https://store.epicgames.com/p/the-sims-4',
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
      source: 'epic',
      score: 80,
    };

    const steamF2P: GameItem = {
      ...epicF2P,
      id: 'steam-f2p-1222670',
      storeName: 'Steam',
      storeUrl: 'https://store.steampowered.com/app/1222670/',
      source: 'steam',
    };

    const result = deduplicateGames([epicF2P, steamF2P]);
    expect(result.length).toBe(1);
    expect(result[0].isFreeToPlay).toBe(true);
    expect(result[0].storeName).toBe('Steam');
  });
});
