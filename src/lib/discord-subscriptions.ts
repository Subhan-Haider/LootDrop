import fs from 'node:fs';
import path from 'node:path';
import { getDiscordWebhooks } from './discord-webhooks';

const subscriptionsFile = path.join(process.cwd(), 'data', 'discord_subscriptions.json');

export function parseDiscordSubscription(value: unknown) {
  if (typeof value !== 'string' || value.length > 512) return null;

  const match = /^https:\/\/discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/(\d+)\/([\w-]+)\/?$/i.exec(value.trim());
  if (!match) return null;

  return { webhookId: match[1], url: 'https://discord.com/api/webhooks/' + match[1] + '/' + match[2] };
}

function readSubscriptions(): Record<string, string> {
  try {
    return JSON.parse(fs.readFileSync(subscriptionsFile, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw error;
  }
}

function writeSubscriptions(subscriptions: Record<string, string>) {
  fs.mkdirSync(path.dirname(subscriptionsFile), { recursive: true });
  const temporaryFile = subscriptionsFile + '.tmp';
  fs.writeFileSync(temporaryFile, JSON.stringify(subscriptions), { mode: 0o600 });
  fs.renameSync(temporaryFile, subscriptionsFile);
}

export function getSubscribedDiscordWebhooks() {
  try {
    return getDiscordWebhooks(...Object.values(readSubscriptions()));
  } catch {
    console.warn('[Discord Subscriptions] Could not read subscriptions');
    return [];
  }
}

export function saveDiscordSubscription(webhookId: string, url: string) {
  const subscriptions = readSubscriptions();
  if (subscriptions[webhookId] === url) return;

  subscriptions[webhookId] = url;
  writeSubscriptions(subscriptions);
}

export function removeDiscordSubscription(webhookId: string, url: string) {
  const subscriptions = readSubscriptions();
  if (subscriptions[webhookId] !== url) return;

  delete subscriptions[webhookId];
  writeSubscriptions(subscriptions);
}

export function listDiscordSubscriptionIds() {
  return Object.keys(readSubscriptions());
}

export function getDiscordSubscriptionUrl(id: string) {
  return parseDiscordSubscription(readSubscriptions()[id])?.url;
}

export function listDiscordSubscriptionUrls() {
  return Object.values(readSubscriptions());
}

export function restoreDiscordSubscriptions(urls: unknown[]) {
  const records = urls.map(parseDiscordSubscription);
  if (records.some(record => record === null)) return null;

  const subscriptions = readSubscriptions();
  let added = 0;
  for (const record of records) {
    if (!record || Object.hasOwn(subscriptions, record.webhookId)) continue;
    subscriptions[record.webhookId] = record.url;
    added++;
  }
  if (added > 0) writeSubscriptions(subscriptions);
  return added;
}

export function removeDiscordSubscriptionById(webhookId: string) {
  const subscriptions = readSubscriptions();
  if (!Object.hasOwn(subscriptions, webhookId)) return;
  delete subscriptions[webhookId];
  writeSubscriptions(subscriptions);
}

export async function verifyDiscordSubscription(webhook: { webhookId: string; url: string }) {
  try {
    const response = await fetch(webhook.url, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if ([401, 403, 404].includes(response.status)) return 'invalid';
    if (!response.ok) return 'unavailable';

    const verified = await response.json();
    return verified?.id === webhook.webhookId && verified.type === 1 ? 'verified' : 'invalid';
  } catch {
    return 'unavailable';
  }
}
