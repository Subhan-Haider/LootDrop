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
  for (const name of ['discord_subscriptions.json', 'notified_discord.json', 'discord_backup.key']) {
    const file = path.join(storage, 'data', name);
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }
  const dataDir = path.join(storage, 'data');
  const deliveryDir = path.join(dataDir, 'discord_deliveries');
  if (fs.existsSync(deliveryDir)) {
    for (const name of fs.readdirSync(deliveryDir)) fs.unlinkSync(path.join(deliveryDir, name));
    fs.rmdirSync(deliveryDir);
  }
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
    expect(fetchMock.mock.calls[1][0]).toBe(webhookUrl + '?wait=true');
    expect((await notify([game])).sentCount).toBe(0);
    expect((await notify([game], true)).sentCount).toBe(0);

    const removed = await routes.DELETE(submission(webhookUrl, 'DELETE'));
    expect(await removed.json()).toEqual({ ok: true });
    expect((await notify([{ ...game, title: 'Another Giveaway' }])).sentCount).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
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

  it('sends tests only to saved destinations and preserves notification history', async () => {
    const visitorUrl = 'https://discord.com/api/webhooks/789/visitor_token?thread_id=987';
    vi.stubEnv('ADMIN_DISCORD_WEBHOOK_URLS', undefined);
    vi.stubEnv('ADMIN_DISCORD_WEBHOOK_URL', visitorUrl);
    const subscriptionsPath = path.join(storage, 'data', 'discord_subscriptions.json');
    const trackerPath = path.join(storage, 'data', 'notified_discord.json');
    const subscription = JSON.stringify({ 123: webhookUrl });
    fs.mkdirSync(path.dirname(subscriptionsPath), { recursive: true });
    fs.writeFileSync(subscriptionsPath, subscription);
    fs.writeFileSync(trackerPath, '["previous-delivery"]');

    const fetchMock = vi.spyOn(global, 'fetch');
    const testWebhook = (selection: object, authenticated = true) => adminRoutes.POST(new Request(
      'http://localhost/api/admin/webhooks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authenticated && { Authorization: 'Bearer mock.admin.session' }),
        },
        body: JSON.stringify({ action: 'test', ...selection }),
      },
    ));
    const auth = () => Response.json({ profile: { role: 'admin' } });
    const member = Response.json({ profile: { role: 'member' } });
    fetchMock
      .mockResolvedValueOnce(member)
      .mockImplementationOnce(async () => auth())
      .mockImplementationOnce(async () => auth())
      .mockResolvedValueOnce(Response.json({ id: 'discord-message' }))
      .mockImplementationOnce(async () => auth())
      .mockResolvedValueOnce(new Response(null, { status: 429 }));

    expect((await testWebhook({ id: '123', type: 'subscription' }, false)).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await testWebhook({ id: '123', type: 'subscription' })).status).toBe(403);
    expect((await testWebhook({ id: '999', type: 'subscription', webhookUrl })).status).toBe(404);
    expect((await testWebhook({ id: '123', type: 'subscription' })).status).toBe(200);
    expect((await testWebhook({ id: '789', type: 'Visitor alerts', thread: '987' })).status).toBe(429);

    const posts = fetchMock.mock.calls.filter(([, options]) => options?.method === 'POST');
    expect(posts.map(([url]) => String(url))).toEqual([webhookUrl + '?wait=true', visitorUrl + '&wait=true']);
    expect(JSON.parse(String(posts[0][1]?.body))).toMatchObject({
      content: expect.stringContaining('LootOps webhook test'),
      allowed_mentions: { parse: [] },
    });
    expect(fs.readFileSync(subscriptionsPath, 'utf8')).toBe(subscription);
    expect(fs.readFileSync(trackerPath, 'utf8')).toBe('["previous-delivery"]');
  });

  it('exports only ciphertext and restores missing subscriptions without replacing existing ones', async () => {
    const subscriptionsPath = path.join(storage, 'data', 'discord_subscriptions.json');
    const keyPath = path.join(storage, 'data', 'discord_backup.key');
    const existingUrl = 'https://discord.com/api/webhooks/456/newer_token';
    fs.mkdirSync(path.dirname(subscriptionsPath), { recursive: true });
    fs.writeFileSync(subscriptionsPath, JSON.stringify({
      123: webhookUrl,
      456: 'https://discord.com/api/webhooks/456/older_token',
    }));
    vi.spyOn(global, 'fetch').mockImplementation(async () => Response.json({ role: 'admin' }));
    const backupRequest = (body: object, authenticated = true) => adminRoutes.POST(new Request(
      'http://localhost/api/admin/webhooks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authenticated && { Authorization: 'Bearer mock.admin.session' }),
        },
        body: JSON.stringify(body),
      },
    ));

    expect((await backupRequest({ action: 'export' }, false)).status).toBe(401);
    expect(fs.existsSync(keyPath)).toBe(false);
    const response = await backupRequest({ action: 'export' });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const { backup } = await response.json();
    expect(backup).toMatch(/^lootops-webhooks-v1\.[\w-]+$/);
    expect(backup).not.toContain('private_token');
    expect(backup).not.toContain('older_token');
    expect((await (await backupRequest({ action: 'export' })).json()).backup).not.toBe(backup);

    fs.writeFileSync(subscriptionsPath, JSON.stringify({ 456: existingUrl }));
    const tamperIndex = backup.indexOf('.') + 5;
    const tampered = backup.slice(0, tamperIndex) + (backup[tamperIndex] === 'a' ? 'b' : 'a') + backup.slice(tamperIndex + 1);
    expect((await backupRequest({ action: 'import', backup: tampered })).status).toBe(422);
    expect(JSON.parse(fs.readFileSync(subscriptionsPath, 'utf8'))).toEqual({ 456: existingUrl });
    expect(await (await backupRequest({ action: 'import', backup })).json()).toEqual({ added: 1 });
    expect(JSON.parse(fs.readFileSync(subscriptionsPath, 'utf8'))).toEqual({ 123: webhookUrl, 456: existingUrl });

    fs.unlinkSync(keyPath);
    expect((await backupRequest({ action: 'import', backup })).status).toBe(422);
    expect(fs.existsSync(keyPath)).toBe(false);
  });

  it('confirms, delivers, tests and removes a LootOps Cloud subscription', async () => {
    const cloudUrl = 'https://server.lootops.me/api/v1/notifications/webhook/sample-channel/private_token';
    const subscriptionsPath = path.join(storage, 'data', 'discord_subscriptions.json');
    fs.writeFileSync(subscriptionsPath, '{}');
    vi.stubEnv('DISCORD_WEBHOOK_URL', undefined);
    vi.stubEnv('DISCORD_WEBHOOK_URLS', undefined);
    vi.useFakeTimers();

    const fetchMock = vi.spyOn(global, 'fetch').mockImplementation(async (url, options) => {
      if (url === 'https://storage.lootops.me/auth/me') return Response.json({ role: 'admin' });
      expect(url).toBe(cloudUrl);
      expect(options).toMatchObject({ method: 'POST', redirect: 'error' });
      return Response.json({ ok: true }, { status: 200 });
    });
    expect((await routes.POST(submission(cloudUrl.replace('/webhook/', '/preview/')))).status).toBe(400);
    expect((await routes.POST(submission(cloudUrl.replace('server.lootops.me', 'example.invalid')))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
    const duplicateSignups = await Promise.all([routes.POST(submission(cloudUrl)), routes.POST(submission(cloudUrl))]);
    expect(duplicateSignups.map(result => result.status)).toEqual([200, 200]);
    expect((await routes.POST(submission(cloudUrl))).status).toBe(200);
    expect(JSON.parse(fs.readFileSync(subscriptionsPath, 'utf8'))).toEqual({ 'cloud:sample-channel': cloudUrl });

    const game = {
      title: 'Cloud giveaway', storeName: 'Steam', isGiveaway: true,
      currentPrice: 0, discountPercent: 100, storeUrl: 'https://store.steampowered.com/app/123',
    } as GameItem;
    const sent = notify([game]);
    await vi.runAllTimersAsync();
    expect((await sent).sentCount).toBe(1);
    expect((await notify([game])).sentCount).toBe(0);
    expect((await notify([{ ...game, promotionEnd: new Date(Date.now() + 86_400_000).toISOString() }])).sentCount).toBe(0);

    const tested = await adminRoutes.POST(new Request('http://localhost/api/admin/webhooks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer mock.admin.session' },
      body: JSON.stringify({ action: 'test', type: 'subscription', id: 'cloud:sample-channel' }),
    }));
    expect(tested.status).toBe(200);
    const messages = fetchMock.mock.calls.filter(([url]) => url === cloudUrl)
      .map(([, options]) => JSON.parse(String(options?.body)));
    expect(messages.map(message => message.title)).toEqual([
      'LootOps alerts connected', 'Cloud giveaway', 'LootOps webhook test',
    ]);
    expect(messages[1]).toEqual({
      title: 'Cloud giveaway', message: 'Free to keep on Steam.', url: game.storeUrl, source: 'LootOps',
    });
    expect((await routes.DELETE(submission(cloudUrl, 'DELETE'))).status).toBe(200);
    expect(JSON.parse(fs.readFileSync(subscriptionsPath, 'utf8'))).toEqual({});
  });

  it('retries only the rejected destination and allows a later giveaway for the same game', async () => {
    const first = 'https://discord.com/api/webhooks/555/first';
    const second = 'https://discord.com/api/webhooks/556/second';
    vi.stubEnv('DISCORD_WEBHOOK_URLS', undefined);
    vi.stubEnv('DISCORD_WEBHOOK_URL', `${first},${second}`);
    vi.useFakeTimers();
    const day = 86_400_000;
    const now = Date.now();
    const game = {
      title: 'Recurring deal', storeName: 'Steam', isGiveaway: true, currentPrice: 0,
      discountPercent: 100, storeUrl: 'https://store.steampowered.com/app/555',
      promotionStart: new Date(now - day).toISOString(), promotionEnd: new Date(now + day).toISOString(),
    } as GameItem;
    const oldGame = { ...game, title: 'Already Notified' };
    const legacyPath = path.join(storage, 'data', 'notified_discord.json');
    fs.writeFileSync(legacyPath, JSON.stringify([`Steam:alreadynotified:${game.promotionEnd}`]));

    const fetchMock = vi.spyOn(global, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValue(new Response(null, { status: 204 }));
    const initial = notify([oldGame, game]);
    const retry = notify([oldGame, game]);
    await vi.runAllTimersAsync();
    expect((await initial).sentCount).toBe(1);
    expect((await retry).sentCount).toBe(1);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([first, second, second]);
    expect((await notify([game])).sentCount).toBe(0);

    vi.setSystemTime(now + 2 * day);
    const recurring = notify([{
      ...game, promotionStart: new Date(now + 2 * day).toISOString(),
      promotionEnd: new Date(now + 3 * day).toISOString(),
    }]);
    await vi.runAllTimersAsync();
    expect((await recurring).sentCount).toBe(1);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([first, second, second, first, second]);
  });

  it('remembers an uncertain send across independent notification workers', async () => {
    vi.stubEnv('DISCORD_WEBHOOK_URLS', undefined);
    vi.stubEnv('DISCORD_WEBHOOK_URL', 'https://discord.com/api/webhooks/777/uncertain');
    const game = {
      title: 'Delivery timed out', storeName: 'Steam', isGiveaway: true,
      currentPrice: 0, discountPercent: 100, storeUrl: 'https://store.steampowered.com/app/777',
    } as GameItem;
    const fetchMock = vi.spyOn(global, 'fetch').mockRejectedValue(new Error('Response lost'));

    vi.resetModules();
    const cwd = vi.spyOn(process, 'cwd').mockReturnValue(storage);
    let otherWorker;
    try {
      otherWorker = (await import('@/lib/discord')).notifyOfficialFreeGames;
    } finally {
      cwd.mockRestore();
    }
    await Promise.all([notify([game]), otherWorker([game])]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((await otherWorker([game])).sentCount).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
