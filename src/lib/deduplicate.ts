import { GameItem } from '@/types/game';

/**
 * Normalizes game titles so minor formatting differences, punctuation,
 * and edition aliases (e.g. "Deluxe Edition" vs "Deluxe", "GOTY" vs "Game of the Year")
 * resolve to the same unique canonical key.
 */
export function getCanonicalBaseTitle(title: string): string {
  if (!title) return '';
  let t = title.trim();

  // 1. Strip common giveaway tags and platform suffixes
  t = t.replace(/\s*Giveaway\s*$/i, '');
  t = t.replace(/\s*[\(\[](?:Epic Games Store|Epic Games|Steam|GOG|PC|Playstation|Xbox|Key|Beta|Playtest)[\)\]]\s*/gi, ' ');

  // 2. Strip subtitle packs/bundles/DLC/editions after colon, hyphen, en-dash, or em-dash
  t = t.replace(
    /[:–—]\s*.*(?:Pack|Bundle|DLC|Key|Add-?on|Skin|Skins|Decal|Chest|Content|Item|Items|Helmet|Emblem|Edition|Version|Bonus|Pass|Expansion).*$/i,
    ''
  );
  t = t.replace(
    /\s*-\s*.*(?:Pack|Bundle|DLC|Key|Add-?on|Skin|Skins|Decal|Chest|Content|Item|Items|Helmet|Emblem|Edition|Version|Bonus|Pass|Expansion).*$/i,
    ''
  );
  t = t.replace(/\s+(?:Vehicle|Soldier|Weapons?)\s+(?:Bundle|Pack).*$/i, '');

  // 3. Strip standalone edition keywords: Deluxe, Ultimate, GOTY, Super Deluxe, etc.
  t = t.replace(
    /\b(?:Super\s+)?(?:Deluxe|Ultimate|Standard|Gold|Complete|Definitive|Enhanced|Collector's?|Special|Remastered|Anniversary|Legacy|Director's?\s+Cut|Game\s+of\s+the\s+Year|GOTY|Premium|Master|Digital)\s*(?:Edition|Version|Upgrade)?\b/gi,
    ''
  );

  // 4. Return normalized alphanumeric lowercase key
  return t.toLowerCase().replace(/[^a-z0-9]/g, '').trim();
}

export function normalizeTitleForDeduplication(title: string): string {
  return getCanonicalBaseTitle(title);
}

/**
 * Checks whether two game items refer to the same store listing (by Steam App ID or Epic slug).
 */
export function isSameStoreOffer(a: GameItem, b: GameItem): boolean {
  if (!a || !b) return false;
  if (a.id && b.id && a.id === b.id) return true;

  // Steam App ID check
  const steamAppA = a.storeUrl?.match(/\/app\/(\d+)/)?.[1];
  const steamAppB = b.storeUrl?.match(/\/app\/(\d+)/)?.[1];
  if (steamAppA && steamAppB && steamAppA === steamAppB) return true;

  // Epic product slug check
  const epicSlugA = a.storeUrl?.match(/\/p\/([^/?#]+)/)?.[1]?.toLowerCase();
  const epicSlugB = b.storeUrl?.match(/\/p\/([^/?#]+)/)?.[1]?.toLowerCase();
  if (epicSlugA && epicSlugB && epicSlugA === epicSlugB) return true;

  return false;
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

  // 2. If both are giveaways or both are free to play, prefer direct official stores over third-party
  if (
    (newItem.isGiveaway && currentItem.isGiveaway) ||
    (newItem.isFreeToPlay && currentItem.isFreeToPlay)
  ) {
    const newTier = STORE_PRIORITY[newItem.storeName] || 1;
    const currTier = STORE_PRIORITY[currentItem.storeName] || 1;
    if (newTier !== currTier) return newTier > currTier;
    // Prefer higher original retail price (e.g. $59.99 full base game over $24.99 stand-in)
    const priceDiff = (newItem.originalPrice || 0) - (currentItem.originalPrice || 0);
    if (Math.abs(priceDiff) > 0.01) return priceDiff > 0;
    return (newItem.score ?? 0) > (currentItem.score ?? 0);
  }

  // 3. Free to Play beats upcoming and paid deals
  if (newItem.isFreeToPlay && currentItem.isUpcoming) return true;
  if (currentItem.isFreeToPlay && newItem.isUpcoming) return false;

  // 4. Upcoming free game beats standard paid deals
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

    // 1. Check if we already have this canonical game title or identical store offer
    let matchedKey: string | null = null;
    if (seenGames.has(normTitle)) {
      matchedKey = normTitle;
    } else {
      for (const [existingKey, existingItem] of seenGames.entries()) {
        if (isSameStoreOffer(item, existingItem)) {
          matchedKey = existingKey;
          break;
        }
        // If both are giveaways or both are free to play and one title contains or starts with the other, or they share the same image
        if (
          (item.isGiveaway || item.isFreeToPlay) &&
          (existingItem.isGiveaway || existingItem.isFreeToPlay)
        ) {
          if (
            normTitle.startsWith(existingKey) ||
            existingKey.startsWith(normTitle) ||
            (normTitle.length >= 10 &&
              existingKey.length >= 10 &&
              (normTitle.includes(existingKey) || existingKey.includes(normTitle))) ||
            (item.imageUrl && existingItem.imageUrl && item.imageUrl === existingItem.imageUrl)
          ) {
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
