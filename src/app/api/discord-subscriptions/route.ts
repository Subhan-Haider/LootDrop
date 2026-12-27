import { NextResponse } from 'next/server';
import {
  parseDiscordSubscription,
  removeDiscordSubscription,
  saveDiscordSubscription,
} from '@/lib/discord-subscriptions';

let rateWindow = 0;
let totalVerifications = 0;
const verificationsByClient = new Map<string, number>();

function canVerify(request: Request) {
  const minute = Math.floor(Date.now() / 60_000);
  if (rateWindow !== minute) {
    rateWindow = minute;
    totalVerifications = 0;
    verificationsByClient.clear();
  }

  const client = request.headers.get('cf-connecting-ip')
    ?? request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
    ?? 'unknown';
  const count = verificationsByClient.get(client) ?? 0;
  if (count >= 5 || totalVerifications >= 30) return false;

  verificationsByClient.set(client, count + 1);
  totalVerifications++;
  return true;
}

async function readWebhook(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return null;

  const reader = request.body?.getReader();
  if (!reader) return null;

  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2048) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
    return parseDiscordSubscription(JSON.parse(body + decoder.decode())?.webhookUrl);
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const webhook = await readWebhook(request);
  if (!webhook) return error('Paste a full Discord channel webhook URL.', 400);
  if (!canVerify(request)) return error('Too many attempts. Try again in a minute.', 429);

  try {
    const response = await fetch(webhook.url, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 401 || response.status === 403 || response.status === 404) {
      return error('Discord could not verify this webhook. Check the URL or copy a new one.', 422);
    }
    if (!response.ok) return error('Discord is temporarily unavailable. Try again shortly.', 503);

    const verified = await response.json();
    if (verified.id !== webhook.webhookId || verified.type !== 1) {
      return error('Use a webhook created for a Discord text channel.', 422);
    }
  } catch {
    return error('Discord is temporarily unavailable. Try again shortly.', 503);
  }

  try {
    saveDiscordSubscription(webhook.webhookId, webhook.url);
    return NextResponse.json({ ok: true });
  } catch {
    return error('LootOps could not save the subscription. Try again shortly.', 503);
  }
}

export async function DELETE(request: Request) {
  const webhook = await readWebhook(request);
  if (!webhook) return error('Paste a full Discord channel webhook URL.', 400);

  try {
    removeDiscordSubscription(webhook.webhookId, webhook.url);
    return NextResponse.json({ ok: true });
  } catch {
    return error('LootOps could not remove the subscription. Try again shortly.', 503);
  }
}
