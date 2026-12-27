import { NextResponse } from 'next/server';
import { getDiscordWebhooks } from '@/lib/discord-webhooks';
import {
  listDiscordSubscriptionIds,
  parseDiscordSubscription,
  removeDiscordSubscriptionById,
  saveDiscordSubscription,
  verifyDiscordSubscription,
} from '@/lib/discord-subscriptions';

function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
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
    const configured = [
      { type: 'Free games', urls: getDiscordWebhooks(process.env.DISCORD_WEBHOOK_URL, process.env.DISCORD_WEBHOOK_URLS) },
      { type: 'Visitor alerts', urls: getDiscordWebhooks(process.env.ADMIN_DISCORD_WEBHOOK_URL, process.env.ADMIN_DISCORD_WEBHOOK_URLS) },
    ];
    return reply({
      subscriptions: listDiscordSubscriptionIds(),
      configured: configured.flatMap(({ type, urls }) => urls.map(webhook => {
        const [id, thread] = JSON.parse(webhook.id);
        return { id, thread, type };
      })),
    });
  } catch {
    return reply({ error: 'Could not read subscriptions' }, 503);
  }
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const webhook = parseDiscordSubscription(body?.webhookUrl);
  if (!webhook) return reply({ error: 'Invalid Discord webhook URL' }, 400);

  const verification = await verifyDiscordSubscription(webhook);
  if (verification === 'invalid') return reply({ error: 'Discord could not verify this webhook' }, 422);
  if (verification === 'unavailable') return reply({ error: 'Discord is unavailable' }, 503);

  try {
    saveDiscordSubscription(webhook.webhookId, webhook.url);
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
  if (typeof id !== 'string' || !/^\d{1,25}$/.test(id)) return reply({ error: 'Invalid webhook ID' }, 400);

  try {
    removeDiscordSubscriptionById(id);
    return reply({ ok: true });
  } catch {
    return reply({ error: 'Could not remove the subscription' }, 503);
  }
}
