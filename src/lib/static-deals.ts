import fs from 'fs';
import path from 'path';
import { GamesDataResponse, GameItem } from '@/types/game';
import { deduplicateGames } from '@/lib/deduplicate';
import { withEpicProductPage } from '@/lib/epic-store-url';

export function getStaticInitialData(): GamesDataResponse | undefined {
  try {
    const filePath = path.join(process.cwd(), 'data', 'cached_deals.json');
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
        const items: GameItem[] = deduplicateGames(parsed.items.flatMap(withEpicProductPage));
        return {
          lastUpdated: parsed.lastUpdated || '2026-11-05T00:00:00.000Z',
          cached: true,
          expiresInSeconds: 300,
          items,
          stats: {
            totalFreeToKeep: items.filter(i => i.isGiveaway).length,
            totalUpcoming: items.filter(i => i.isUpcoming).length,
            totalFreeToPlay: items.filter(i => i.isFreeToPlay).length,
            totalDeals: items.filter(i => i.gameType === 'on-sale' || i.gameType === 'deal' || (!i.isGiveaway && !i.isFreeToPlay && !i.isUpcoming)).length,
            totalEndingSoon: items.filter(i => i.isEndingSoon).length,
            maxDiscount: Math.max(...items.map(i => i.discountPercent || 0), 0),
          },
        };
      }
    }
  } catch (e) {
    // Fall back to undefined if file is inaccessible
  }
  return undefined;
}
