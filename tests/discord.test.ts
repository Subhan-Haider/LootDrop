import fs from 'fs';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { isOfficialFreeGame, getFreeGameDiscordWebhooks, notifyOfficialFreeGames } from '@/lib/discord';
import { GameItem } from '@/types/game';

describe('Discord Notification Filter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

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

  it('merges the plural and legacy settings, cleans entries and skips duplicates and invalid URLs', () => {
    const first = 'https://discordapp.com/api/webhooks/123/abc';
    const second = 'https://discord.com/api/webhooks/456/def';
    vi.stubEnv('DISCORD_WEBHOOK_URLS', `  ${first}. , https://discord.example/api/webhooks/789/invalid,\n${second}`);
    vi.stubEnv('DISCORD_WEBHOOK_URL', 'https://discord.com/api/webhooks/123/abc');

    expect(getFreeGameDiscordWebhooks().map(webhook => webhook.url)).toEqual([first, second]);
  });

  it('retries only the failed destination when delivery runs overlap', async () => {
    vi.useFakeTimers();
    const first = 'https://discord.com/api/webhooks/123/abc';
    const second = 'https://discord.com/api/webhooks/456/def';
    vi.stubEnv('DISCORD_WEBHOOK_URLS', undefined);
    vi.stubEnv('DISCORD_WEBHOOK_URL', `${first},${second}`);

    const legacyGame = { ...baseItem, title: 'Already Notified' };
    const legacyKey = `Epic Games Store:alreadynotified:${baseItem.promotionEnd}`;
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readFileSync').mockReturnValue(JSON.stringify([legacyKey]));
    const write = vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {});
    const fetchMock = vi.spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const initial = notifyOfficialFreeGames([legacyGame, baseItem]);
    const retry = notifyOfficialFreeGames([legacyGame, baseItem]);
    await vi.runAllTimersAsync();

    expect(await initial).toEqual({ sentCount: 1, notifiedTitles: ['Test Game (Epic Games Store)'] });
    expect(await retry).toEqual({ sentCount: 1, notifiedTitles: ['Test Game (Epic Games Store)'] });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([first, second, second]);
    expect(write).toHaveBeenCalledTimes(2);
    expect(String(write.mock.lastCall?.[1])).toContain(legacyKey);
    expect(String(write.mock.lastCall?.[1])).not.toContain('/api/webhooks/');
    expect(await notifyOfficialFreeGames([baseItem])).toEqual({ sentCount: 0, notifiedTitles: [] });
  });
});
