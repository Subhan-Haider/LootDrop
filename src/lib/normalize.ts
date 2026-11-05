import { GameItem, GamesDataResponse } from '@/types/game';
import { deduplicateGames } from '@/lib/deduplicate';

export function normalizeAndAggregateGames(
  epicGiveaways: GameItem[],
  epicUpcoming: GameItem[],
  epicDeals: GameItem[],
  steamGiveaways: GameItem[],
  steamDeals: GameItem[],
  freeToPlayItems: GameItem[],
  cheapSharkDeals: GameItem[]
): GamesDataResponse {
  // Combine all items with strict priority:
  // 1. Verified Active Giveaways (Epic & Steam 100% off)
  // 2. Verified Upcoming Giveaways (Epic)
  // 3. Verified Always Free-to-Play games (Steam)
  // 4. Paid Deals on Sale (Epic, Steam, CheapShark)
  const rawList = [
    ...epicGiveaways,
    ...steamGiveaways,
    ...epicUpcoming,
    ...freeToPlayItems,
    ...epicDeals,
    ...steamDeals,
    ...cheapSharkDeals,
  ];

  const deduplicated = deduplicateGames(rawList);

  // Strict Expiration Filter: Purge any giveaway or deal whose promotion has ended
  const now = Date.now();
  const items = deduplicated.filter(item => {
    if (item.promotionEnd) {
      const end = new Date(item.promotionEnd).getTime();
      if (!isNaN(end) && end <= now) {
        return false;
      }
    }
    return true;
  });

  // Compute summary stats
  let totalFreeToKeep = 0;
  let totalUpcoming = 0;
  let totalFreeToPlay = 0;
  let totalDeals = 0;
  let totalEndingSoon = 0;
  let maxDiscount = 0;

  for (const item of items) {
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

  const nowIso = new Date().toISOString();

  return {
    lastUpdated: nowIso,
    cached: false,
    expiresInSeconds: 300, // 5 minutes max
    items,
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
