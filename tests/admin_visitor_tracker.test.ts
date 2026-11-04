import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST, getAdminDiscordWebhookUrl } from '@/app/api/track-visit/route';
import { NextRequest } from 'next/server';

describe('Admin Visitor Discord Notification Tracker', () => {
  const origEnv = process.env.ADMIN_DISCORD_WEBHOOK_URL;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.ADMIN_DISCORD_WEBHOOK_URL =
      'https://discord.com/api/webhooks/1234567890/test_admin_webhook_token';
  });

  afterEach(() => {
    process.env.ADMIN_DISCORD_WEBHOOK_URL = origEnv;
  });

  it('safely extracts and cleans ADMIN_DISCORD_WEBHOOK_URL from .env', () => {
    process.env.ADMIN_DISCORD_WEBHOOK_URL =
      '  https://discord.com/api/webhooks/123/token.  ';
    expect(getAdminDiscordWebhookUrl()).toBe(
      'https://discord.com/api/webhooks/123/token'
    );

    delete process.env.ADMIN_DISCORD_WEBHOOK_URL;
    expect(getAdminDiscordWebhookUrl()).toBeNull();
  });

  it('safely skips notification if ADMIN_DISCORD_WEBHOOK_URL is missing from .env', async () => {
    delete process.env.ADMIN_DISCORD_WEBHOOK_URL;
    const fetchSpy = vi.spyOn(global, 'fetch');

    const req = new NextRequest('http://localhost:3000/api/track-visit', {
      method: 'POST',
      headers: {
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      body: JSON.stringify({ path: '/' }),
    });

    const res = await POST(req);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.skipped).toBe('no_webhook');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('successfully handles visitor tracking and sends Discord webhook', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(null, { status: 204 })
    );

    const req = new NextRequest('http://localhost:3000/api/track-visit', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
        'cf-connecting-ip': '203.0.113.195',
        'cf-ipcountry': 'US',
        'cf-ipcity': 'New York',
      },
      body: JSON.stringify({
        path: '/deals',
        referrer: 'https://www.google.com/',
        screen: '1920x1080',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.ok).toBe(true);

    expect(fetchSpy).toHaveBeenCalled();
    const [callUrl, callOptions] = fetchSpy.mock.calls[0];
    expect(callUrl).toContain('discord.com/api/webhooks');

    const sentPayload = JSON.parse(callOptions?.body as string);
    expect(sentPayload.username).toBe('LootOps Live Traffic');
    expect(sentPayload.embeds[0].title).toBe('🟢 New Website Visitor');

    const fields = sentPayload.embeds[0].fields;
    const pathField = fields.find((f: { name: string }) => f.name.includes('Landing Page'));
    expect(pathField.value).toBe('`/deals`');

    const locField = fields.find((f: { name: string }) => f.name.includes('Location'));
    expect(locField.value).toContain('New York, US');

    const sourceField = fields.find((f: { name: string }) => f.name.includes('Traffic Source'));
    expect(sourceField.value).toContain('Google Search');
  });

  it('filters out known search engine crawler bots without sending Discord webhook', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch');

    const botAgents = [
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'AhrefsBot/7.0; +http://ahrefs.com/robot/',
      'SemrushBot/7~bl; +http://www.semrush.com/bot.html',
    ];

    for (const ua of botAgents) {
      const req = new NextRequest('http://localhost:3000/api/track-visit', {
        method: 'POST',
        headers: {
          'user-agent': ua,
          'cf-connecting-ip': '198.51.100.42',
        },
        body: JSON.stringify({ path: '/' }),
      });

      const res = await POST(req);
      const data = await res.json();
      expect(data.skipped).toBe('bot');
    }

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rate-limits rapid subsequent requests from the same IP', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(null, { status: 204 })
    );

    const testIp = '198.51.100.99';

    // First visit: allowed
    const req1 = new NextRequest('http://localhost:3000/api/track-visit', {
      method: 'POST',
      headers: {
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        'cf-connecting-ip': testIp,
      },
      body: JSON.stringify({ path: '/' }),
    });

    const res1 = await POST(req1);
    const data1 = await res1.json();
    expect(data1.ok).toBe(true);
    expect(data1.rateLimited).toBeUndefined();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Second visit immediately after: rate limited
    const req2 = new NextRequest('http://localhost:3000/api/track-visit', {
      method: 'POST',
      headers: {
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        'cf-connecting-ip': testIp,
      },
      body: JSON.stringify({ path: '/free-games' }),
    });

    const res2 = await POST(req2);
    const data2 = await res2.json();
    expect(data2.rateLimited).toBe(true);
    // Should NOT have sent another Discord webhook
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

