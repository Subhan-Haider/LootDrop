import { GameItem } from '@/types/game';

/**
 * Normalizes game titles so minor formatting differences, punctuation,
 * and edition aliases (e.g. "Deluxe Edition" vs "Deluxe", "GOTY" vs "Game of the Year")
 * resolve to the same unique canonical key.
 */
export function normalizeTitleForDeduplication(title: string): string {
  return title
    .toLowerCase()
    .replace(/\b(deluxe\s+edition|deluxe)\b/gi, 'deluxe')
    .replace(/\b(ultimate\s+edition|ultimate)\b/gi, 'ultimate')
    .replace(/\b(standard\s+edition|standard)\b/gi, 'standard')
    .replace(/\b(game\s+of\s+the\s+year\s+edition|goty\s+edition|goty)\b/gi, 'goty')
    .replace(/\b(gold\s+edition|gold)\b/gi, 'gold')
    .replace(/\b(complete\s+edition|complete)\b/gi, 'complete')
    .replace(/\b(definitive\s+edition|definitive)\b/gi, 'definitive')
    .replace(/\b(enhanced\s+edition|enhanced)\b/gi, 'enhanced')
    .replace(/[^a-z0-9]/g, '')
    .trim();
}

const STORE_PRIORITY: Record<string, number> = {
  Steam: 10,
  'Epic Games Store': 9,
  GOG: 8,
  'Humble Store': 7,
  GreenManGaming: 7,
  Fanatical: 6,
  Gamesplanet: 5,
  Other: 1,
};

/**
 * Determines whether newItem is a better deal than currentItem for the same game.
 */
function isBetterDeal(newItem: GameItem, currentItem: GameItem): boolean {
  // 1. Giveaways always win over paid deals or upcoming
  if (newItem.isGiveaway && !currentItem.isGiveaway) return true;
  if (!newItem.isGiveaway && currentItem.isGiveaway) return false;

  // 2. If both are giveaways, prefer direct official stores over third-party
  if (newItem.isGiveaway && currentItem.isGiveaway) {
    const newTier = STORE_PRIORITY[newItem.storeName] || 1;
    const currTier = STORE_PRIORITY[currentItem.storeName] || 1;
    if (newTier !== currTier) return newTier > currTier;
    return (newItem.score ?? 0) > (currentItem.score ?? 0);
  }

  // 3. Upcoming free game beats standard paid deals
  if (newItem.isUpcoming && !currentItem.isUpcoming) return true;
  if (!newItem.isUpcoming && currentItem.isUpcoming) return false;

  // 4. For paid deals, compare prices
  const newPrice = newItem.currentPrice ?? Infinity;
  const currPrice = currentItem.currentPrice ?? Infinity;
  const priceDiff = currPrice - newPrice;

  // If one is noticeably cheaper (> 50 cents), the lower price wins
  if (priceDiff > 0.5) return true;
  if (priceDiff < -0.5) return false;

  // If prices are virtually the same (within 50 cents), prefer reputable major store
  const newTier = STORE_PRIORITY[newItem.storeName] || 1;
  const currTier = STORE_PRIORITY[currentItem.storeName] || 1;
  if (newTier !== currTier) return newTier > currTier;

  // If same store tier, prefer higher discount percentage
  const newDiscount = newItem.discountPercent ?? 0;
  const currDiscount = currentItem.discountPercent ?? 0;
  if (newDiscount !== currDiscount) return newDiscount > currDiscount;

  // Finally prefer higher ranking score
  return (newItem.score ?? 0) > (currentItem.score ?? 0);
}

/**
 * Deduplicate listings representing the same game across stores.
 * Never show the same game multiple times - selects the single best deal.
 */
export function deduplicateGames(items: GameItem[]): GameItem[] {
  const seenGames = new Map<string, GameItem>();

  for (const item of items) {
    const normTitle = normalizeTitleForDeduplication(item.title);
    if (!normTitle) continue;

    // Check for exact normalized match, or giveaway pack/bundle alias of an active giveaway
    let matchedKey: string | null = null;
    if (seenGames.has(normTitle)) {
      matchedKey = normTitle;
    } else if (item.isGiveaway) {
      for (const [existingKey, existingItem] of seenGames.entries()) {
        if (existingItem.isGiveaway) {
          const isSubsetOrPack =
            (normTitle.startsWith(existingKey) && (item.title.includes(':') || item.title.includes('-') || item.title.includes('Pack') || item.title.includes('Bundle'))) ||
            (existingKey.startsWith(normTitle) && (existingItem.title.includes(':') || existingItem.title.includes('-') || existingItem.title.includes('Pack') || existingItem.title.includes('Bundle')));
          if (isSubsetOrPack) {
            matchedKey = existingKey;
            break;
          }
        }
      }
    }

    if (matchedKey) {
      const existing = seenGames.get(matchedKey)!;
      if (isBetterDeal(item, existing)) {
        const merged: GameItem = {
          ...item,
          originalPrice: Math.max(item.originalPrice || 0, existing.originalPrice || 0),
          promotionEnd: item.promotionEnd || existing.promotionEnd,
          promotionStart: item.promotionStart || existing.promotionStart,
          description: item.description || existing.description,
        };
        seenGames.delete(matchedKey);
        seenGames.set(normTitle, merged);
      } else {
        existing.originalPrice = Math.max(existing.originalPrice || 0, item.originalPrice || 0);
        if (!existing.promotionEnd && item.promotionEnd) {
          existing.promotionEnd = item.promotionEnd;
        }
        if (!existing.promotionStart && item.promotionStart) {
          existing.promotionStart = item.promotionStart;
        }
        if (!existing.description && item.description) {
          existing.description = item.description;
        }
      }
    } else {
      seenGames.set(normTitle, item);
    }
  }

  return Array.from(seenGames.values());
}
