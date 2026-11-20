import fs from 'fs';
import path from 'path';
import { GamesDataResponse, GameItem } from '@/types/game';
import { fetchEpicPromotions, getVerifiedEpicFreeToPlay } from './providers/epic';
import { fetchSteamPromotions, fetchSteamFreeWeekends, getVerifiedSteamFreeToPlay } from './providers/steam';
import { fetchCheapSharkDeals } from './providers/cheapshark';
import { normalizeAndAggregateGames } from './normalize';
import { deduplicateGames } from './deduplicate';
import { notifyOfficialFreeGames } from './discord';
import { notifyOfficialFreeGamesToReddit } from './reddit';
import { withEpicProductPage } from './epic-store-url';

interface CacheStorage {
  data: GamesDataResponse | null;
  timestamp: number;
}

// 5 minutes max cache as required by specification
const FREE_GAMES_CACHE_TTL_MS = 5 * 60 * 1000;

function persistCachedDealsToDisk(response: GamesDataResponse): void {
  try {
    const filePath = path.join(process.cwd(), 'data', 'cached_deals.json');
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(response, null, 2), 'utf-8');
  } catch (err) {
    // Non-fatal in environments where disk write is restricted
  }
}

const globalForCache = global as unknown as { __LootOpsCache?: CacheStorage };
const cache: CacheStorage = globalForCache.__LootOpsCache || { data: null, timestamp: 0 };
if (!globalForCache.__LootOpsCache) {
  globalForCache.__LootOpsCache = cache;
}

/**
 * Recheck offer expiration every time cached data is used.
 * Never let an expired offer remain visible just because it is cached.
 */
function recheckCachedExpirations(cachedResponse: GamesDataResponse): GamesDataResponse {
  const now = Date.now();
  let hasExpiredItems = false;

  const validItems: GameItem[] = [];

  for (const item of cachedResponse.items) {
    // 1. Recheck active giveaways: must not have passed end date
    if (item.isGiveaway && item.promotionEnd) {
      const end = new Date(item.promotionEnd).getTime();
      if (!isNaN(end) && now >= end) {
        console.log(`[Cache Expiration Recheck] Giveaway "${item.title}" expired at ${item.promotionEnd}. Removing from cached output.`);
        hasExpiredItems = true;
        continue;
      }
    }

    // 2. Recheck active giveaways: must have passed start date
    if (item.isGiveaway && item.promotionStart) {
      const start = new Date(item.promotionStart).getTime();
      if (!isNaN(start) && now < start) {
        console.log(`[Cache Expiration Recheck] Giveaway "${item.title}" has not started yet (starts ${item.promotionStart}). Removing.`);
        hasExpiredItems = true;
        continue;
      }
    }

    // 3. Recheck upcoming promotions: if they reached start date, they need fresh fetch to become active
    if (item.isUpcoming && item.promotionStart) {
      const start = new Date(item.promotionStart).getTime();
      if (!isNaN(start) && now >= start) {
        console.log(`[Cache Expiration Recheck] Upcoming giveaway "${item.title}" reached start time ${item.promotionStart}.`);
        hasExpiredItems = true;
      }
    }

    validItems.push(...withEpicProductPage(item));
  }

  // Always enforce universal deduplication on cached items
  const deduplicatedItems = deduplicateGames(validItems);

  // Recompute stats
  let totalFreeToKeep = 0;
  let totalUpcoming = 0;
  let totalFreeToPlay = 0;
  let totalDeals = 0;
  let totalEndingSoon = 0;
  let maxDiscount = 0;

  for (const item of deduplicatedItems) {
    if (item.isGiveaway) totalFreeToKeep++;
    if (item.isUpcoming) totalUpcoming++;
    if (item.isFreeToPlay) totalFreeToPlay++;
    if (item.gameType === 'on-sale' || item.gameType === 'deal') {
      totalDeals++;
      if (item.discountPercent && item.discountPercent > maxDiscount) {
        maxDiscount = item.discountPercent;
      }
    }
    if (item.isEndingSoon) totalEndingSoon++;
  }

  return {
    ...cachedResponse,
    cached: true,
    lastUpdated: cachedResponse.lastUpdated,
    items: deduplicatedItems,
    stats: {
      totalFreeToKeep,
      totalUpcoming,
      totalFreeToPlay,
      totalDeals,
      totalEndingSoon,
      maxDiscount,
    },
  };
}

export async function getAggregatedGamesData(forceRefresh = false): Promise<GamesDataResponse> {
  const now = Date.now();

  // Return fresh cached data if available, but ALWAYS recheck expiration on every read!
  if (!forceRefresh && cache.data && now - cache.timestamp < FREE_GAMES_CACHE_TTL_MS) {
    const remainingSeconds = Math.max(
      0,
      Math.round((FREE_GAMES_CACHE_TTL_MS - (now - cache.timestamp)) / 1000)
    );
    const revalidated = recheckCachedExpirations(cache.data);
    if (revalidated.items.length !== cache.data.items.length) {
      persistCachedDealsToDisk(revalidated);
    }
    cache.data = revalidated;
    return {
      ...revalidated,
      expiresInSeconds: remainingSeconds,
    };
  }

  // Fetch all providers in parallel with failure isolation
  const [epicResult, steamResult, steamFwResult, cheapSharkResult] = await Promise.allSettled([
    fetchEpicPromotions(),
    fetchSteamPromotions(),
    fetchSteamFreeWeekends(),
    fetchCheapSharkDeals(),
  ]);

  const epicData =
    epicResult.status === 'fulfilled'
      ? epicResult.value
      : { giveaways: [], upcoming: [], deals: [] };

  const steamData =
    steamResult.status === 'fulfilled'
      ? steamResult.value
      : { giveaways: [], deals: [] };

  const cheapSharkDeals =
    cheapSharkResult.status === 'fulfilled' ? cheapSharkResult.value : [];

  // Strictly limited-time free-to-play promotions (e.g. Free Weekends with expiration dates)
  const freeToPlayItems: GameItem[] =
    steamFwResult.status === 'fulfilled' ? steamFwResult.value : [];

  // Aggregate and normalize
  const response = normalizeAndAggregateGames(
    epicData.giveaways,
    epicData.upcoming,
    epicData.deals,
    steamData.giveaways,
    steamData.deals,
    freeToPlayItems,
    cheapSharkDeals
  );

  // If a source fails, do not silently reuse expired giveaway data as current!
  if (response.items.length === 0 && cache.data) {
    console.warn('[Cache Fallback] Providers failed, re-validating older cache without expired giveaways.');
    const safeFallback = recheckCachedExpirations(cache.data);
    return {
      ...safeFallback,
      expiresInSeconds: 60,
    };
  }

  // Update in-memory cache and persist to disk
  cache.data = response;
  cache.timestamp = now;
  persistCachedDealsToDisk(response);

  // Notify Discord for any newly detected official free games (Steam & Epic)
  notifyOfficialFreeGames(response.items).catch(err => {
    console.warn('[Discord Notification Background Warning]:', err);
  });

  // Notify Reddit for any newly detected official free games (Steam & Epic) & delete expired posts
  notifyOfficialFreeGamesToReddit(response.items).catch(err => {
    console.warn('[Reddit Notification Background Warning]:', err);
  });

  return response;
}
