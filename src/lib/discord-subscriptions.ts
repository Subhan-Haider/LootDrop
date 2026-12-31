import fs from 'node:fs';
import path from 'node:path';
import { sendLootOpsCloudNotification } from './lootops-cloud-webhooks';

const subscriptionsFile = path.join(process.cwd(), 'data', 'discord_subscriptions.json');
const subscriptionState = globalThis as typeof globalThis & {
  lootopsPendingSubscriptions?: Map<string, ReturnType<typeof verifyWebhookSubscription>>;
};
const pendingSubscriptions = subscriptionState.lootopsPendingSubscriptions ??= new Map();

export function parseWebhookSubscription(value: unknown) {
  if (typeof value !== 'string' || value.length > 512) return null;

  const trimmed = value.trim();
  const cloud = /^https:\/\/server\.lootops\.me\/api\/v1\/notifications\/webhook\/([\w-]{1,128})\/([\w-]{1,256})\/?$/.exec(trimmed);
  if (cloud) {
    const id = 'cloud:' + cloud[1];
    return {
      provider: 'cloud' as const, subscriptionId: id, id,
      url: 'https://server.lootops.me/api/v1/notifications/webhook/' + cloud[1] + '/' + cloud[2],
    };
  }

  const discord = /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/(\d{1,25})\/([\w-]+)\/?(?:\?([^\s#]*))?$/i.exec(trimmed);
  if (!discord) return null;

  const params = new URLSearchParams(discord[3]);
  const threads = params.getAll('thread_id');
  const thread = threads[0] ?? null;
  if (threads.length > 1 || (thread !== null && !/^\d{1,25}$/.test(thread))) return null;
  const webhookId = discord[1];
  const url = 'https://discord.com/api/webhooks/' + webhookId + '/' + discord[2];
  return {
    provider: 'discord' as const, webhookId,
    subscriptionId: thread ? webhookId + ':' + thread : webhookId,
    id: JSON.stringify([webhookId, thread]),
    url: thread ? url + '?thread_id=' + thread : url,
  };
}

export function isWebhookSubscriptionId(id: unknown): id is string {
  return typeof id === 'string' && /^(?:\d{1,25}(?::\d{1,25})?|cloud:[\w-]{1,128})$/.test(id);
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

export function getSubscribedWebhooks() {
  try {
    const parsed = Object.values(readSubscriptions()).map(parseWebhookSubscription).filter(webhook => webhook !== null);
    return Array.from(new Map(parsed.map(webhook => [webhook.id, webhook])).values());
  } catch {
    console.warn('[Discord Subscriptions] Could not read subscriptions');
    return [];
  }
}

function saveDiscordSubscription(webhookId: string, url: string) {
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

export function getWebhookSubscription(id: string) {
  return parseWebhookSubscription(readSubscriptions()[id]);
}

export function listDiscordSubscriptionUrls() {
  return Object.values(readSubscriptions());
}

export function restoreDiscordSubscriptions(urls: unknown[]) {
  const records = urls.map(parseWebhookSubscription);
  if (records.some(record => record === null)) return null;

  const subscriptions = readSubscriptions();
  let added = 0;
  for (const record of records) {
    if (!record || Object.hasOwn(subscriptions, record.subscriptionId)) continue;
    subscriptions[record.subscriptionId] = record.url;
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

export async function subscribeToWebhook(
  webhook: NonNullable<ReturnType<typeof parseWebhookSubscription>>,
  canVerify?: () => boolean
) {
  if (readSubscriptions()[webhook.subscriptionId] === webhook.url) return 'verified';
  const existing = pendingSubscriptions.get(webhook.url);
  if (existing) return existing;
  if (canVerify && !canVerify()) return 'rate-limited';

  const verification = verifyWebhookSubscription(webhook).then(result => {
    if (result === 'verified') saveDiscordSubscription(webhook.subscriptionId, webhook.url);
    return result;
  });
  pendingSubscriptions.set(webhook.url, verification);
  try {
    return await verification;
  } finally {
    pendingSubscriptions.delete(webhook.url);
  }
}

async function verifyWebhookSubscription(webhook: NonNullable<ReturnType<typeof parseWebhookSubscription>>) {
  try {
    if (webhook.provider === 'cloud') {
      const status = await sendLootOpsCloudNotification(webhook.url, {
        title: 'LootOps alerts connected',
        message: 'This channel will receive alerts for free Steam and Epic Games Store giveaways.',
      });
      if (status >= 200 && status < 300) return 'verified';
      return status < 500 && status !== 429 ? 'invalid' : 'unavailable';
    }

    const url = webhook.url.split('?')[0];
    const response = await fetch(url, {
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
