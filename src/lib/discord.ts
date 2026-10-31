import fs from 'fs';
import path from 'path';
import { GameItem } from '@/types/game';

const TRACKER_FILE = path.join(process.cwd(), 'data', 'notified_discord.json');

// In-memory set for fast lookup
const notifiedKeys = new Set<string>();
let isLoaded = false;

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

/**
 * Clean & extract the Discord webhook URL, removing whitespace and trailing periods.
 */
export function getDiscordWebhookUrl(): string | null {
  const raw = process.env.DISCORD_WEBHOOK_URL;
  if (!raw) return null;
  const cleaned = raw.trim().replace(/\.+$/, '');
  return cleaned.startsWith('https://discord') ? cleaned : null;
}

/**
 * Filter strictly for official free games from Steam or Epic Games Store.
 * Third-party key claims (Other) are strictly excluded.
 */
export function isOfficialFreeGame(item: GameItem): boolean {
  if (!item.isGiveaway) return false;
  if (item.storeName === 'Other') return false;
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
 * Sends a rich Discord embed notification for an official free game.
 */
export async function sendDiscordFreeGameEmbed(
  webhookUrl: string,
  game: GameItem
): Promise<boolean> {
  const isEpic = game.storeName === 'Epic Games Store';
  // Theme color: Epic Blue (0x0078F2) or Steam Dark/Navy (0x1B2838) or Brand Green (0x22C55E)
  const embedColor = isEpic ? 0x0078f2 : 0x22c55e;

  const originalPriceFormatted =
    game.originalPrice && game.originalPrice > 0
      ? `~~$${game.originalPrice.toFixed(2)}~~ **FREE** (-100%)`
      : '**FREE** (-100%)';

  const endTimestamp = game.promotionEnd ? new Date(game.promotionEnd).getTime() : null;
  const timeRemainingField =
    endTimestamp && !isNaN(endTimestamp)
      ? {
        name: '⏰ Claim Before',
        value: `<t:${Math.floor(endTimestamp / 1000)}:R>`,
        inline: true,
      }
      : null;

  const payload = {
    username: 'LootOps Alerts',
    avatar_url: 'https://cdn-icons-png.flaticon.com/512/824/824367.png',
    embeds: [
      {
        title: `🎮 Free on ${game.storeName}: ${game.title}`,
        url: game.storeUrl,
        description: `**${game.title}** is currently **100% FREE** to keep on **${game.storeName}**!\nClaim it now to permanently add it to your game library.`,
        color: embedColor,
        fields: [
          {
            name: '🏪 Store',
            value: `[${game.storeName}](${game.storeUrl})`,
            inline: true,
          },
          {
            name: '💰 Price',
            value: originalPriceFormatted,
            inline: true,
          },
          ...(timeRemainingField ? [timeRemainingField] : []),
        ],
        image: game.imageUrl ? { url: game.imageUrl } : undefined,
        footer: {
          text: 'LootOps • Official Free Game Notification',
        },
        timestamp: new Date().toISOString(),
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
    });

    if (!res.ok) {
      console.warn(`[Discord Notification] Webhook failed with HTTP ${res.status}: ${await res.text()}`);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[Discord Notification] Error sending webhook:', error);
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
  const webhookUrl = getDiscordWebhookUrl();
  if (!webhookUrl) {
    return { sentCount: 0, notifiedTitles: [] };
  }

  loadNotifiedKeys();

  const officialFreeGames = games.filter(isOfficialFreeGame);
  const notifiedTitles: string[] = [];
  let sentCount = 0;

  for (const game of officialFreeGames) {
    const key = getOfferKey(game);

    if (!forceNotify && notifiedKeys.has(key)) {
      continue;
    }

    const success = await sendDiscordFreeGameEmbed(webhookUrl, game);
    if (success) {
      notifiedKeys.add(key);
      notifiedTitles.push(`${game.title} (${game.storeName})`);
      sentCount++;
      // Polite rate-limit delay between multiple webhooks
      await new Promise(resolve => setTimeout(resolve, 800));
    }
  }

  if (sentCount > 0) {
    saveNotifiedKeys();
  }

  return { sentCount, notifiedTitles };
}
