import { describe, it, expect } from 'vitest';
import { isOfficialFreeGame, getDiscordWebhookUrl } from '@/lib/discord';
import { GameItem } from '@/types/game';

describe('Discord Notification Filter', () => {
  const baseItem: GameItem = {
    id: 'test-1',
    title: 'Test Game',
    imageUrl: 'https://example.com/img.jpg',
    storeName: 'Epic Games Store',
    storeUrl: 'https://store.epicgames.com/p/test',
    gameType: 'giveaway',
    originalPrice: 19.99,
    currentPrice: 0,
    currency: 'USD',
    discountPercent: 100,
    promotionStart: new Date().toISOString(),
    promotionEnd: new Date(Date.now() + 86400000).toISOString(),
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

  it('accepts official Epic Games Store giveaways', () => {
    expect(isOfficialFreeGame(baseItem)).toBe(true);
  });

  it('accepts official Steam giveaways', () => {
    const steamItem: GameItem = {
      ...baseItem,
      storeName: 'Steam',
      storeUrl: 'https://store.steampowered.com/app/12345',
      source: 'steam',
    };
    expect(isOfficialFreeGame(steamItem)).toBe(true);
  });

  it('rejects third-party claims (Other)', () => {
    const thirdPartyItem: GameItem = {
      ...baseItem,
      storeName: 'Other',
      storeUrl: 'https://gamerpower.com/open/loot',
    };
    expect(isOfficialFreeGame(thirdPartyItem)).toBe(false);
  });

  it('rejects paid deals on sale even if store is Steam/Epic', () => {
    const paidDeal: GameItem = {
      ...baseItem,
      isGiveaway: false,
      gameType: 'on-sale',
      currentPrice: 9.99,
    };
    expect(isOfficialFreeGame(paidDeal)).toBe(false);
  });

  it('rejects upcoming giveaways that are not live yet', () => {
    const upcoming: GameItem = {
      ...baseItem,
      isUpcoming: true,
    };
    expect(isOfficialFreeGame(upcoming)).toBe(false);
  });

  it('rejects permanently free-to-play titles', () => {
    const f2p: GameItem = {
      ...baseItem,
      isFreeToPlay: true,
    };
    expect(isOfficialFreeGame(f2p)).toBe(false);
  });

  it('rejects expired giveaways', () => {
    const expired: GameItem = {
      ...baseItem,
      promotionEnd: new Date(Date.now() - 3600000).toISOString(),
    };
    expect(isOfficialFreeGame(expired)).toBe(false);
  });

  it('cleans webhook URL with trailing periods or whitespace', () => {
    const original = process.env.DISCORD_WEBHOOK_URL;
    process.env.DISCORD_WEBHOOK_URL =
      'https://discordapp.com/api/webhooks/123/abc. ';
    const cleaned = getDiscordWebhookUrl();
    expect(cleaned).toBe('https://discordapp.com/api/webhooks/123/abc');
    process.env.DISCORD_WEBHOOK_URL = original;
  });
});
