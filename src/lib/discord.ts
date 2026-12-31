import fs from 'fs';
import path from 'path';
import { GameItem } from '@/types/game';
import { getDiscordWebhooks } from './discord-webhooks';
import { getSubscribedWebhooks } from './discord-subscriptions';
import { sendLootOpsCloudNotification } from './lootops-cloud-webhooks';

const TRACKER_FILE = path.join(process.cwd(), 'data', 'notified_discord.json');
const DELIVERY_BATCH_SIZE = 10;

// In-memory set for fast lookup
const notifiedKeys = new Set<string>();
let isLoaded = false;
let pendingNotifications = Promise.resolve();

function loadNotifiedKeys(): void {
  if (isLoaded) return;
  try {
    if (fs.existsSync(TRACKER_FILE)) {
      const content = fs.readFileSync(TRACKER_FILE, 'utf-8');
      const array = JSON.parse(content);
      if (Array.isArray(array)) {
        for (const k of array) {
          notifiedKeys.add(k);
        }
      }
    }
  } catch (err) {
    console.warn('[Discord Notification] Could not read notified tracking file:', err);
  }
  isLoaded = true;
}

function saveNotifiedKeys(): void {
  try {
    const dir = path.dirname(TRACKER_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(TRACKER_FILE, JSON.stringify(Array.from(notifiedKeys), null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Discord Notification] Could not write notified tracking file:', err);
  }
}

export function getFreeGameDiscordWebhooks() {
  return getDiscordWebhooks(process.env.DISCORD_WEBHOOK_URLS, process.env.DISCORD_WEBHOOK_URL);
}

/**
 * Filter strictly for official free games from Steam or Epic Games Store.
 * Third-party key claims (Other), upcoming freebies, permanently free-to-play,
 * expired promotions, and paid deals are strictly excluded.
 */
export function isOfficialFreeGame(item: GameItem): boolean {
  if (!item.isGiveaway) return false;
  if (item.storeName === 'Other') return false;
  // Exclude upcoming giveaways that aren't live yet
  if (item.isUpcoming) return false;
  // Exclude permanently free-to-play titles
  if (item.isFreeToPlay) return false;
  // Exclude promotions that have already expired
  if (item.promotionEnd && new Date(item.promotionEnd).getTime() <= Date.now()) return false;
  // Exclude items that are not 100% free
  if (
    (item.currentPrice !== null && item.currentPrice > 0) ||
    (item.discountPercent !== undefined && item.discountPercent !== 100)
  ) {
    return false;
  }
  return item.storeName === 'Epic Games Store' || item.storeName === 'Steam';
}

/**
 * Builds the canonical notification tracking key for an offer.
 */
function getOfferKey(item: GameItem): string {
  const normTitle = item.title.toLowerCase().replace(/[^a-z0-9]/g, '');
  const end = item.promotionEnd ? new Date(item.promotionEnd).toISOString() : 'no-end';
  return `${item.storeName}:${normTitle}:${end}`;
}

/**
 * Sends a clean, simple Discord embed notification for an official free game.
 */
export async function sendDiscordFreeGameEmbed(
  webhookUrl: string,
  game: GameItem
): Promise<boolean> {
  const isEpic = game.storeName === 'Epic Games Store';
  // Theme color: Epic Blue (0x0078F2) or Steam Sky Blue (0x66C0F4)
  const embedColor = isEpic ? 0x0078f2 : 0x66c0f4;

  const normalPrice =
    game.originalPrice && game.originalPrice > 0
      ? ` (Normally ~~$${game.originalPrice.toFixed(2)}~~)`
      : '';

  const endTimestamp = game.promotionEnd ? new Date(game.promotionEnd).getTime() : null;
  const hasEndTime = endTimestamp && !isNaN(endTimestamp) && endTimestamp > Date.now();
  const timeText = hasEndTime ? `\n⏰ Ends: <t:${Math.floor(endTimestamp / 1000)}:R>` : '';

  const title = game.title.replace(/🎮/g, '').trim();

  const payload = {
    username: 'LootOps',
    avatar_url: 'https://lootops.me/icon-512.png',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title,
        url: game.storeUrl,
        description: `Free to keep on **${game.storeName}**${normalPrice}${timeText}\n\n👉 **[Claim Game](${game.storeUrl})**`,
        color: embedColor,
        image: game.imageUrl ? { url: game.imageUrl } : undefined,
        footer: {
          text: 'LootOps • Built by S. Tech Studio',
          icon_url: 'https://lootops.me/icon.png',
        },
      },
    ],
  };

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });

    await res.body?.cancel();
    if (!res.ok) {
      console.warn(`[Discord Notification] Webhook failed with HTTP ${res.status}`);
      return false;
    }

    return true;
  } catch {
    console.error('[Discord Notification] Error sending webhook');
    return false;
  }
}

async function sendCloudFreeGameAlert(url: string, game: GameItem) {
  try {
    const status = await sendLootOpsCloudNotification(url, {
      title: game.title,
      message: `Free to keep on ${game.storeName}.`,
      url: game.storeUrl,
    });
    return status === 201;
  } catch {
    return false;
  }
}

/**
 * Inspects a list of games, detects new official Steam / Epic Games Store free games,
 * and notifies Discord via webhook. Avoids duplicate notifications.
 */
export async function notifyOfficialFreeGames(
  games: GameItem[],
  forceNotify = false
): Promise<{ sentCount: number; notifiedTitles: string[] }> {
  // Cache refreshes and manual notifications can overlap in the same process.
  const result = pendingNotifications.then(() => deliverFreeGameNotifications(games, forceNotify));
  pendingNotifications = result.then(() => undefined, () => undefined);
  return result;
}

async function deliverFreeGameNotifications(
  games: GameItem[],
  forceNotify: boolean
) {
  const configuredWebhooks = getFreeGameDiscordWebhooks();
  const configuredIds = new Set(configuredWebhooks.map(webhook => webhook.id));
  const subscriptions = forceNotify ? [] : getSubscribedWebhooks()
    .filter(webhook => !configuredIds.has(webhook.id));
  const webhooks = [
    ...configuredWebhooks.map(webhook => ({ ...webhook, subscribed: false, provider: 'discord' as const })),
    ...subscriptions.map(webhook => ({ ...webhook, subscribed: true })),
  ];
  if (webhooks.length === 0) return { sentCount: 0, notifiedTitles: [] };

  loadNotifiedKeys();

  const officialFreeGames = games.filter(isOfficialFreeGame);
  const notifiedTitles: string[] = [];

  for (const game of officialFreeGames) {
    const key = getOfferKey(game);
    // Existing tracker entries recorded delivery for the entire offer.
    const previouslyNotified = notifiedKeys.has(key);
    const pending = webhooks.filter(webhook =>
      forceNotify || ((webhook.subscribed || !previouslyNotified) && !notifiedKeys.has(`${webhook.id}:${key}`))
    );

    let delivered = false;
    for (let index = 0; index < pending.length; index += DELIVERY_BATCH_SIZE) {
      const batch = pending.slice(index, index + DELIVERY_BATCH_SIZE);
      const deliveries = await Promise.all(batch.map(async webhook => {
        const url = new URL(webhook.url);
        if (webhook.subscribed && webhook.provider === 'discord') url.searchParams.set('wait', 'true');
        const success = webhook.provider === 'cloud'
          ? await sendCloudFreeGameAlert(webhook.url, game)
          : await sendDiscordFreeGameEmbed(webhook.subscribed ? url.href : webhook.url, game);
        if (success) notifiedKeys.add(`${webhook.id}:${key}`);
        return success;
      }));
      if (deliveries.some(Boolean)) delivered = true;
    }

    if (delivered) {
      notifiedTitles.push(`${game.title} (${game.storeName})`);
      // Space out successive alerts sent to the same destination.
      await new Promise(resolve => setTimeout(resolve, 800));
    }
  }

  if (notifiedTitles.length > 0) {
    saveNotifiedKeys();
  }

  return { sentCount: notifiedTitles.length, notifiedTitles };
}
