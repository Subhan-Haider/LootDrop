import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  formatRedditTitle,
  formatRedditSelfText,
  getRedditConfig,
  notifyOfficialFreeGamesToReddit,
  resetRedditNotifiedState,
  deleteRedditPost,
  deleteExpiredRedditPosts,
  recordActiveRedditPost,
  loadActiveRedditPosts,
  saveActiveRedditPosts,
} from '../src/lib/reddit';
import { GameItem } from '../src/types/game';

describe('Reddit Bot Unit Tests', () => {
  const baseItem: GameItem = {
    id: 'reddit-test-1',
    title: 'LootOps Test Giveaway Game',
    imageUrl: 'https://example.com/cover.jpg',
    storeName: 'Epic Games Store',
    storeUrl: 'https://store.epicgames.com/p/lootops-test-game',
    gameType: 'giveaway',
    originalPrice: 24.99,
    currentPrice: 0,
    currency: 'USD',
    discountPercent: 100,
    promotionStart: '2026-10-31T15:00:00Z',
    promotionEnd: new Date(Date.now() + 7 * 86400000).toISOString(),
    historicalLow: 0,
    historicalLowCurrency: 'USD',
    isGiveaway: true,
    isFreeToPlay: false,
    isUpcoming: false,
    isEndingSoon: false,
    lastUpdated: '2026-10-31T16:00:00Z',
    source: 'epic',
    score: 95,
  };

  beforeEach(() => {
    resetRedditNotifiedState();
    saveActiveRedditPosts([]);
    vi.restoreAllMocks();
  });

  describe('Post Title & Body Formatting', () => {
    it('formats Epic Games post title with price and 100% OFF', () => {
      const title = formatRedditTitle(baseItem);
      expect(title).toBe('[Epic Games] LootOps Test Giveaway Game ($24.99 -> FREE / 100% OFF)');
    });

    it('formats Steam post title properly', () => {
      const steamItem: GameItem = {
        ...baseItem,
        title: 'MAFIA HOTEL',
        storeName: 'Steam',
        storeUrl: 'https://store.steampowered.com/app/99999',
        originalPrice: 1.99,
      };
      const title = formatRedditTitle(steamItem);
      expect(title).toBe('[Steam] MAFIA HOTEL ($1.99 -> FREE / 100% OFF)');
    });

    it('formats self-text with markdown link, expiration and support link', () => {
      const text = formatRedditSelfText(baseItem);
      expect(text).toContain('Claim LootOps Test Giveaway Game on Epic Games');
      expect(text).toContain('https://store.epicgames.com/p/lootops-test-game');
      expect(text).toContain('FREE (100% OFF)');
      expect(text).toContain('https://lootops.me');
      expect(text).toContain('https://support.subhanh.com/');
    });
  });

  describe('Configuration Validation', () => {
    it('returns null when credentials are not configured', () => {
      const originalEnv = process.env;
      process.env = { ...originalEnv };
      delete process.env.REDDIT_CLIENT_ID;
      delete process.env.REDDIT_CLIENT_SECRET;
      delete process.env.REDDIT_USERNAME;
      delete process.env.REDDIT_PASSWORD;

      expect(getRedditConfig()).toBeNull();
      process.env = originalEnv;
    });

    it('parses valid configuration with defaults', () => {
      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        REDDIT_CLIENT_ID: 'test_client_id_123',
        REDDIT_CLIENT_SECRET: 'test_client_secret_456',
        REDDIT_USERNAME: 'lootops_bot',
        REDDIT_PASSWORD: 'secret_password_789',
        REDDIT_SUBREDDIT: 'r/FreeGameFindings',
      };

      const config = getRedditConfig();
      expect(config).not.toBeNull();
      expect(config?.clientId).toBe('test_client_id_123');
      expect(config?.clientSecret).toBe('test_client_secret_456');
      expect(config?.username).toBe('lootops_bot');
      expect(config?.subreddit).toBe('FreeGameFindings'); // Strips r/ prefix
      expect(config?.postKind).toBe('link');

      process.env = originalEnv;
    });
  });

  describe('Dispatch & Deduplication', () => {
    it('returns error when config is missing during dispatch', async () => {
      const originalEnv = process.env;
      process.env = { ...originalEnv };
      delete process.env.REDDIT_CLIENT_ID;

      const res = await notifyOfficialFreeGamesToReddit([baseItem]);
      expect(res.success).toBe(false);
      expect(res.error).toContain('not configured');

      process.env = originalEnv;
    });

    it('successfully posts and prevents duplicate submissions', async () => {
      const originalEnv = process.env;
      process.env = {
        ...originalEnv,
        REDDIT_CLIENT_ID: 'test_id',
        REDDIT_CLIENT_SECRET: 'test_secret',
        REDDIT_USERNAME: 'test_user',
        REDDIT_PASSWORD: 'test_password',
        REDDIT_SUBREDDIT: 'LootOps',
      };

      // Mock fetch for OAuth token and Reddit post submission
      global.fetch = vi.fn().mockImplementation((url: string) => {
        if (url.includes('/api/v1/access_token')) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ access_token: 'fake_mock_token', expires_in: 3600 }),
          });
        }
        if (url.includes('/api/submit')) {
          return Promise.resolve({
            ok: true,
            json: () =>
              Promise.resolve({
                json: {
                  data: {
                    url: 'https://reddit.com/r/LootOps/comments/mock123/sorry_were_closed',
                    id: 'mock123',
                  },
                },
              }),
          });
        }
        return Promise.reject(new Error('Unknown URL: ' + url));
      }) as any;

      const dynamicItem: GameItem = {
        ...baseItem,
        title: `LootOps Unique Game ${Date.now()}_${Math.random()}`,
      };

      // First run: should submit
      const run1 = await notifyOfficialFreeGamesToReddit([dynamicItem]);
      expect(run1.success).toBe(true);
      expect(run1.sentCount).toBe(1);
      expect(run1.postedTitles).toContain(dynamicItem.title);

      // Second run without force: duplicate must be skipped
      const run2 = await notifyOfficialFreeGamesToReddit([dynamicItem]);
      expect(run2.success).toBe(true);
      expect(run2.sentCount).toBe(0);

      // Third run with force: should re-submit
      const run3 = await notifyOfficialFreeGamesToReddit([dynamicItem], true);
      expect(run3.success).toBe(true);
      expect(run3.sentCount).toBe(1);

      process.env = originalEnv;
    });
  });

  describe('Auto-Deletion of Expired Reddit Posts', () => {
    it('deletes a post via Reddit /api/del endpoint', async () => {
      let deletedPostId = '';
      global.fetch = vi.fn().mockImplementation((url: string, opts: any) => {
        if (url.includes('/api/del')) {
          deletedPostId = new URLSearchParams(opts.body).get('id') || '';
          return Promise.resolve({ ok: true, text: () => Promise.resolve('{}') });
        }
        return Promise.reject(new Error('Unknown URL: ' + url));
      }) as any;

      const config = {
        username: 'test_user',
        subreddit: 'lootops_bot_dev',
        userAgent: 'test_agent',
        postKind: 'link' as const,
      };

      const result = await deleteRedditPost('mock_post_123', config, 'test_token');
      expect(result.success).toBe(true);
      expect(deletedPostId).toBe('t3_mock_post_123');
    });

    it('sweeps and deletes only expired deals while keeping active ones', async () => {
      const deletedIds: string[] = [];
      global.fetch = vi.fn().mockImplementation((url: string, opts: any) => {
        if (url.includes('/api/v1/access_token')) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve({ access_token: 'fake_mock_token', expires_in: 3600 }),
          });
        }
        if (url.includes('/api/del')) {
          const id = new URLSearchParams(opts.body).get('id') || '';
          deletedIds.push(id);
          return Promise.resolve({ ok: true, text: () => Promise.resolve('{}') });
        }
        return Promise.reject(new Error('Unknown URL: ' + url));
      }) as any;

      const activePosts = [
        {
          id: 'game-expired-1',
          title: 'Expired Free Game 1',
          postId: 't3_exp001',
          postUrl: 'https://reddit.com/r/test/comments/exp001',
          expiresAt: '2026-10-01T00:00:00Z', // in the past
          postedAt: '2026-09-25T00:00:00Z',
          store: 'Epic Games Store',
        },
        {
          id: 'game-active-2',
          title: 'Still Active Free Game 2',
          postId: 't3_act002',
          postUrl: 'https://reddit.com/r/test/comments/act002',
          expiresAt: '2026-12-31T23:59:59Z', // in the future
          postedAt: '2026-10-31T00:00:00Z',
          store: 'Steam',
        },
      ];

      saveActiveRedditPosts(activePosts);

      const config = {
        username: 'test_user',
        subreddit: 'lootops_bot_dev',
        userAgent: 'test_agent',
        postKind: 'link' as const,
        accessToken: 'fake_token',
      };

      const sweep = await deleteExpiredRedditPosts(config, new Date('2026-11-01T12:00:00Z'));

      expect(sweep.deletedCount).toBe(1);
      expect(sweep.deletedTitles).toContain('Expired Free Game 1');
      expect(sweep.remainingCount).toBe(1);
      expect(deletedIds).toContain('t3_exp001');

      const remaining = loadActiveRedditPosts();
      expect(remaining.length).toBe(1);
      expect(remaining[0].title).toBe('Still Active Free Game 2');
      saveActiveRedditPosts([]);
    });
  });
});
