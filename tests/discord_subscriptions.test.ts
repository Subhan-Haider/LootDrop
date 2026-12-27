import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { GameItem } from '@/types/game';

const webhookUrl = 'https://discord.com/api/webhooks/123/private_token';
let storage: string;
let routes: typeof import('@/app/api/discord-subscriptions/route');
let adminRoutes: typeof import('@/app/api/admin/webhooks/route');
let notify: typeof import('@/lib/discord').notifyOfficialFreeGames;

beforeAll(async () => {
  storage = fs.mkdtempSync(path.join(os.tmpdir(), 'lootops-discord-test-'));
  const cwd = vi.spyOn(process, 'cwd').mockReturnValue(storage);
  try {
    routes = await import('@/app/api/discord-subscriptions/route');
    adminRoutes = await import('@/app/api/admin/webhooks/route');
    ({ notifyOfficialFreeGames: notify } = await import('@/lib/discord'));
  } finally {
    cwd.mockRestore();
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

afterAll(() => {
  for (const name of ['discord_subscriptions.json', 'notified_discord.json']) {
    const file = path.join(storage, 'data', name);
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  const dataDir = path.join(storage, 'data');
  if (fs.existsSync(dataDir)) fs.rmdirSync(dataDir);
  fs.rmdirSync(storage);
});

function submission(url: string, method = 'POST') {
  return new Request('http://localhost/api/discord-subscriptions', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ webhookUrl: url }),
  });
}

describe('Discord alert subscriptions', () => {
  it('rejects other hosts and a Discord webhook that could not be verified', async () => {
    const fetchMock = vi.spyOn(global, 'fetch').mockResolvedValue(new Response(null, { status: 404 }));
    const invalid = await routes.POST(submission('https://discord.example/api/webhooks/123/private_token'));
    expect(invalid.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();

    const unverified = await routes.POST(submission(webhookUrl));
    expect(unverified.status).toBe(422);
    expect(await unverified.text()).not.toContain('private_token');
    expect(fs.existsSync(path.join(storage, 'data', 'discord_subscriptions.json'))).toBe(false);
  });

  it('saves a verified webhook, sends a giveaway once, and stops after unsubscribe', async () => {
    vi.stubEnv('DISCORD_WEBHOOK_URL', undefined);
    vi.stubEnv('DISCORD_WEBHOOK_URLS', undefined);
    vi.useFakeTimers();
    const fetchMock = vi.spyOn(global, 'fetch')
      .mockResolvedValueOnce(Response.json({ id: '123', type: 1 }))
      .mockResolvedValueOnce(Response.json({ id: '123', type: 1 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const subscribed = await routes.POST(submission(webhookUrl));
    expect(await subscribed.json()).toEqual({ ok: true });
    expect(fetchMock.mock.calls[0]).toEqual([webhookUrl, expect.objectContaining({ redirect: 'error' })]);
    expect((await routes.POST(submission(webhookUrl))).status).toBe(200);
    await routes.DELETE(submission(webhookUrl.replace('private_token', 'wrong_token'), 'DELETE'));

    const game = {
      title: 'Test Steam Giveaway',
      storeName: 'Steam',
      isGiveaway: true,
      currentPrice: 0,
      discountPercent: 100,
      storeUrl: 'https://store.steampowered.com/app/123',
    } as GameItem;
    fs.writeFileSync(path.join(storage, 'data', 'notified_discord.json'), '["Steam:teststeamgiveaway:no-end"]');

    const sent = notify([game]);
    await vi.runAllTimersAsync();
    expect((await sent).sentCount).toBe(1);
    expect(fetchMock.mock.calls[2][0]).toBe(webhookUrl + '?wait=true');
    expect((await notify([game])).sentCount).toBe(0);
    expect((await notify([game], true)).sentCount).toBe(0);

    const removed = await routes.DELETE(submission(webhookUrl, 'DELETE'));
    expect(await removed.json()).toEqual({ ok: true });
    expect((await notify([{ ...game, title: 'Another Giveaway' }])).sentCount).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('requires a Storage admin session, manages subscriptions, and returns IDs only', async () => {
    vi.stubEnv('DISCORD_WEBHOOK_URLS', undefined);
    vi.stubEnv('DISCORD_WEBHOOK_URL', 'https://discord.com/api/webhooks/456/configured_token');
    vi.stubEnv('ADMIN_DISCORD_WEBHOOK_URLS', undefined);
    vi.stubEnv('ADMIN_DISCORD_WEBHOOK_URL', undefined);
    const destination = 'http://localhost/api/admin/webhooks';
    const headers = { Authorization: 'Bearer mock.admin.session', 'Content-Type': 'application/json' };
    const fetchMock = vi.spyOn(global, 'fetch');
    expect((await adminRoutes.GET(new Request(destination))).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce(Response.json({}, { status: 401 }));
    expect((await adminRoutes.DELETE(new Request(destination, {
      method: 'DELETE', headers, body: JSON.stringify({ id: '123' }),
    }))).status).toBe(401);
    expect(fetchMock).toHaveBeenLastCalledWith('https://storage.lootops.me/auth/me', expect.objectContaining({
      headers: expect.objectContaining({ Authorization: headers.Authorization }),
      cache: 'no-store',
      redirect: 'error',
    }));

    fetchMock.mockResolvedValueOnce(Response.json({ profile: { role: 'member' } }));
    expect((await adminRoutes.POST(new Request(destination, {
      method: 'POST', headers, body: JSON.stringify({ webhookUrl, role: 'admin' }),
    }))).status).toBe(403);

    fetchMock.mockRejectedValueOnce(new Error('Storage offline'));
    expect((await adminRoutes.GET(new Request(destination, { headers }))).status).toBe(503);

    fetchMock
      .mockResolvedValueOnce(Response.json({ profile: { role: 'super_admin' } }))
      .mockResolvedValueOnce(Response.json({ id: '123', type: 1 }))
      .mockResolvedValueOnce(Response.json({ role: 'admin' }))
      .mockResolvedValueOnce(Response.json({ profile: { role: 'super_admin' } }));
    const added = await adminRoutes.POST(new Request(destination, {
      method: 'POST', headers, body: JSON.stringify({ webhookUrl }),
    }));
    expect(added.status).toBe(200);
    const listed = await adminRoutes.GET(new Request(destination, { headers }));
    expect(listed.headers.get('Cache-Control')).toBe('no-store');
    expect(await listed.json()).toEqual({
      subscriptions: ['123'],
      configured: [{ id: '456', thread: null, type: 'Free games' }],
    });
    const removed = await adminRoutes.DELETE(new Request(destination, {
      method: 'DELETE', headers, body: JSON.stringify({ id: '123' }),
    }));
    expect(removed.status).toBe(200);
    expect(fs.readFileSync(path.join(storage, 'data', 'discord_subscriptions.json'), 'utf8')).toBe('{}');
  });
});
