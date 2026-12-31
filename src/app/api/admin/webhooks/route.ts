import { NextResponse } from 'next/server';
import { exportDiscordBackup, importDiscordBackup } from '@/lib/discord-backups';
import { getDiscordWebhooks } from '@/lib/discord-webhooks';
import {
  getWebhookSubscription,
  isWebhookSubscriptionId,
  listDiscordSubscriptionIds,
  parseWebhookSubscription,
  removeDiscordSubscriptionById,
  saveDiscordSubscription,
  verifyWebhookSubscription,
} from '@/lib/discord-subscriptions';
import { sendLootOpsCloudNotification } from '@/lib/lootops-cloud-webhooks';

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function getConfiguredWebhooks() {
  const groups = [
    { type: 'Free games', urls: getDiscordWebhooks(process.env.DISCORD_WEBHOOK_URL, process.env.DISCORD_WEBHOOK_URLS) },
    { type: 'Visitor alerts', urls: getDiscordWebhooks(process.env.ADMIN_DISCORD_WEBHOOK_URL, process.env.ADMIN_DISCORD_WEBHOOK_URLS) },
  ];
  return groups.flatMap(({ type, urls }) => urls.map(webhook => {
    const [id, thread] = JSON.parse(webhook.id) as [string, string | null];
    return { id, thread, type, url: webhook.url };
  }));
}

async function requireAdmin(request: Request) {
  const header = request.headers.get('Authorization') ?? '';
  if (header.length > 3607 || !/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/i.test(header)) {
    return reply({ error: 'Sign in to continue' }, 401);
  }

  try {
    const response = await fetch('https://storage.lootops.me/auth/me', {
      headers: { Authorization: header, Accept: 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 401) return reply({ error: 'Sign in again' }, 401);
    if (response.status === 403) return reply({ error: 'Administrator access is required' }, 403);
    if (response.ok) {
      const data = await response.json();
      const role = (data?.profile ?? data)?.role;
      if (data?.success === false) return reply({ error: 'Sign in again' }, 401);
      if (role !== 'admin' && role !== 'super_admin') return reply({ error: 'Administrator access is required' }, 403);
      return null;
    }
  } catch {
    // A failed Storage lookup never grants access.
  }
  return reply({ error: 'LootOps Storage is unavailable' }, 503);
}

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  try {
    return reply({
      subscriptions: listDiscordSubscriptionIds(),
      configured: getConfiguredWebhooks().map(({ id, thread, type }) => ({ id, thread, type })),
    });
  } catch {
    return reply({ error: 'Could not read subscriptions' }, 503);
  }
}

async function sendTest({ id, type, thread = null }: { id?: unknown; type?: unknown; thread?: unknown }) {
  if (!isWebhookSubscriptionId(id)
      || (type !== 'subscription' && type !== 'Free games' && type !== 'Visitor alerts')
      || (thread !== null && (typeof thread !== 'string' || !/^\d{1,25}$/.test(thread)))) {
    return reply({ error: 'Invalid webhook selection' }, 400);
  }

  try {
    const subscription = type === 'subscription' ? getWebhookSubscription(id) : null;
    const savedUrl = type === 'subscription'
      ? subscription?.url
      : getConfiguredWebhooks().find(webhook => webhook.id === id && webhook.type === type && webhook.thread === thread)?.url;
    if (!savedUrl) return reply({ error: 'Webhook not found' }, 404);

    if (subscription?.provider === 'cloud') {
      const status = await sendLootOpsCloudNotification(savedUrl, {
        title: 'LootOps webhook test',
        message: 'This is a test notification from the LootOps admin dashboard.',
      });
      if (status === 201) return reply({ ok: true });
      if (status === 429) return reply({ error: 'Webhook provider rate limited the test message' }, 429);
      if (status < 500) return reply({ error: 'Webhook provider rejected the test message' }, 422);
      return reply({ error: 'Could not confirm delivery' }, 503);
    }

    const destination = new URL(savedUrl);
    destination.searchParams.set('wait', 'true');
    const response = await fetch(destination, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'LootOps',
        content: '**LootOps webhook test**\nThis is a test notification from the LootOps admin dashboard.',
        allowed_mentions: { parse: [] },
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    await response.body?.cancel().catch(() => {});
    if (response.ok) return reply({ ok: true });
    if (response.status === 429) return reply({ error: 'Discord rate limited the test message' }, 429);
    if (response.status < 500) return reply({ error: 'Discord rejected the test message' }, 422);
  } catch {
    // A timed-out send may still have reached Discord.
  }
  return reply({ error: 'Could not confirm delivery' }, 503);
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  if (body?.action === 'export' || body?.action === 'import') {
    try {
      if (body.action === 'export') {
        const backup = exportDiscordBackup();
        return backup === null ? reply({ error: 'Backup exceeds the size limit' }, 413) : reply({ backup });
      }
      const added = importDiscordBackup(body.backup);
      return added === null ? reply({ error: 'Invalid backup for this site' }, 422) : reply({ added });
    } catch {
      return reply({ error: 'Could not access webhook backup storage' }, 503);
    }
  }
  if (body?.action === 'test') return sendTest(body);
  const webhook = parseWebhookSubscription(body?.webhookUrl);
  if (!webhook) return reply({ error: 'Paste a Discord or LootOps Cloud webhook URL' }, 400);

  const verification = await verifyWebhookSubscription(webhook);
  if (verification === 'invalid') return reply({ error: 'Could not verify this webhook' }, 422);
  if (verification === 'unavailable') return reply({ error: 'Webhook provider is unavailable' }, 503);

  try {
    saveDiscordSubscription(webhook.subscriptionId, webhook.url);
    return reply({ ok: true });
  } catch {
    return reply({ error: 'Could not save the subscription' }, 503);
  }
}

export async function DELETE(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const id = body?.id;
  if (!isWebhookSubscriptionId(id)) return reply({ error: 'Invalid webhook ID' }, 400);

  try {
    removeDiscordSubscriptionById(id);
    return reply({ ok: true });
  } catch {
    return reply({ error: 'Could not remove the subscription' }, 503);
  }
}
