import { timingSafeEqual } from 'node:crypto';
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

function authorized(request: Request) {
  const key = process.env.LOOTOPS_WEBHOOK_ADMIN_KEY;
  if (!key || key.length < 32) return false;

  const expected = Buffer.from(key);
  const received = Buffer.from(request.headers.get('x-lootops-webhook-admin-key') ?? '');
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) return reply({ error: 'Unauthorized' }, 401);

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
  if (!authorized(request)) return reply({ error: 'Unauthorized' }, 401);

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
  if (!authorized(request)) return reply({ error: 'Unauthorized' }, 401);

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
