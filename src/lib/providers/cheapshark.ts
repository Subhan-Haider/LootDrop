import { GameItem, StoreName } from '@/types/game';
import { CheapSharkDealSchema, safeParseJson } from '@/lib/validation';
import { calculateDealScore } from '@/lib/scoring';

const USER_AGENT = 'LootOpsApp/1.0 (contact@LootOps.me)';

const STORE_MAP: Record<string, StoreName> = {
  '1': 'Steam',
  '2': 'Other',
  '3': 'GreenManGaming',
  '7': 'GOG',
  '11': 'Humble Store',
  '15': 'Fanatical',
  '25': 'Epic Games Store',
  '27': 'Gamesplanet',
};

function resolveDirectStoreUrl(
  storeName: StoreName,
  title: string,
  steamAppID?: string | null,
  thumbUrl?: string | null,
  dealID?: string
): string {
  // If CheapShark dealID is present and store is not directly Steam with verified appID,
  // link directly to the specific retailer deal page via CheapShark's tracked redirect
  if (dealID) {
    if (storeName === 'Steam' && steamAppID) {
      const isSub = thumbUrl?.includes('/subs/');
      return isSub
        ? `https://store.steampowered.com/sub/${steamAppID}/`
        : `https://store.steampowered.com/app/${steamAppID}/`;
    }
    // CheapShark returns dealID already percent-encoded; normalize to avoid double-encoding
    const normalizedDealId = encodeURIComponent(decodeURIComponent(dealID));
    return `https://www.cheapshark.com/redirect?dealID=${normalizedDealId}`;
  }

  const query = encodeURIComponent(title.trim());

  if (storeName === 'Steam') {
    if (steamAppID) {
      const isSub = thumbUrl?.includes('/subs/');
      return isSub
        ? `https://store.steampowered.com/sub/${steamAppID}/`
        : `https://store.steampowered.com/app/${steamAppID}/`;
    }
    return `https://store.steampowered.com/search/?term=${query}`;
  }

  switch (storeName) {
    case 'GreenManGaming':
      return `https://www.greenmangaming.com/search?query=${query}`;
    case 'Fanatical':
      return `https://www.fanatical.com/en/search?search=${query}`;
    case 'Humble Store':
      return `https://www.humblebundle.com/store/search?sort=bestselling&search=${query}`;
    case 'GOG':
      return `https://www.gog.com/en/games?query=${query}`;
    case 'Epic Games Store':
      return `https://store.epicgames.com/browse?q=${query}`;
    case 'Gamesplanet':
      return `https://us.gamesplanet.com/search?query=${query}`;
    case 'Other':
    default:
      if (steamAppID) {
        const isSub = thumbUrl?.includes('/subs/');
        return isSub
          ? `https://store.steampowered.com/sub/${steamAppID}/`
          : `https://store.steampowered.com/app/${steamAppID}/`;
      }
      return `https://store.steampowered.com/search/?term=${query}`;
  }
}

// In-memory cache for historical lows
const historicalLowCache = new Map<string, { price: number }>();

export async function fetchHistoricalLow(gameId: string): Promise<number | null> {
  if (historicalLowCache.has(gameId)) {
    return historicalLowCache.get(gameId)!.price;
  }
  try {
    const res = await fetch(`https://www.cheapshark.com/api/1.0/games?id=${gameId}`, {
      headers: { 'User-Agent': USER_AGENT },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.cheapestPriceEver?.price) {
        const price = parseFloat(data.cheapestPriceEver.price);
        historicalLowCache.set(gameId, { price });
        return price;
      }
    }
  } catch {
    // Fail silently on single lookup
  }
  return null;
}

export async function fetchCheapSharkDeals(): Promise<GameItem[]> {
  try {
    const [ratingRes, savingsRes] = await Promise.all([
      fetch('https://www.cheapshark.com/api/1.0/deals?pageSize=40&sortBy=Deal%20Rating&onSale=1', {
        headers: { 'User-Agent': USER_AGENT },
        next: { revalidate: 900 },
      }),
      fetch('https://www.cheapshark.com/api/1.0/deals?pageSize=30&sortBy=Savings&onSale=1', {
        headers: { 'User-Agent': USER_AGENT },
        next: { revalidate: 900 },
      }),
    ]);

    const ratingDeals = ratingRes.ok ? await ratingRes.json() : [];
    const savingsDeals = savingsRes.ok ? await savingsRes.json() : [];

    const seenIds = new Set<string>();
    const combined: any[] = [];
    for (const d of [...ratingDeals, ...savingsDeals]) {
      if (d.dealID && !seenIds.has(d.dealID)) {
        seenIds.add(d.dealID);
        combined.push(d);
      }
    }

    // Pre-fetch historical lows for top 12 deals in parallel
    const topGameIds = combined.slice(0, 12).map(d => d.gameID).filter(Boolean);
    await Promise.all(topGameIds.map(id => fetchHistoricalLow(id)));

    const items: GameItem[] = [];

    for (const raw of combined) {
      const parsed = safeParseJson(raw, CheapSharkDealSchema);
      if (!parsed) continue;

      // Filter out deals that are no longer actively on sale
      if (parsed.isOnSale === '0') continue;

      const salePrice = parseFloat(parsed.salePrice) || 0;
      const normalPrice = parseFloat(parsed.normalPrice) || salePrice;
      const discountPercent = Math.round(parseFloat(parsed.savings) || 0);
      const dealRating = parseFloat(parsed.dealRating) || 0;

      // Exclude zero-price or missing price deals from CheapShark to avoid fake/stale giveaways
      if (salePrice <= 0 || normalPrice <= 0) {
        console.log(`[CheapShark Excluded] "${parsed.title}": Unverified zero price ($${salePrice}). Excluded from deals.`);
        continue;
      }

      const storeName = STORE_MAP[parsed.storeID] || 'Other';
      const storeUrl = resolveDirectStoreUrl(
        storeName,
        parsed.title,
        parsed.steamAppID,
        parsed.thumb,
        parsed.dealID
      );

      // Use the verified store image thumbnail directly from CheapShark
      const imageUrl = parsed.thumb;

      const historicalLow = historicalLowCache.get(parsed.gameID)?.price ?? null;
      const isHistoricalLow =
        historicalLow !== null && salePrice > 0 && salePrice <= historicalLow + 0.05;

      const score = calculateDealScore({
        isGiveaway: false,
        isHistoricalLow,
        discountPercent,
        currentPrice: salePrice,
        isEndingSoon: false,
        dealRating,
      });

      items.push({
        id: `cs-${parsed.dealID}`,
        title: parsed.title,
        imageUrl,
        storeName,
        storeUrl,
        gameType: 'on-sale',
        originalPrice: normalPrice,
        currentPrice: salePrice,
        currency: 'USD',
        discountPercent,
        promotionStart: null,
        promotionEnd: null,
        historicalLow,
        historicalLowCurrency: 'USD',
        isGiveaway: false,
        isFreeToPlay: false,
        isUpcoming: false,
        isEndingSoon: false,
        lastUpdated: new Date().toISOString(),
        source: 'cheapshark',
        dealRating,
        metacriticScore:
          parsed.metacriticScore && parsed.metacriticScore !== '0'
            ? parseInt(parsed.metacriticScore, 10)
            : null,
        steamRatingPercent: parsed.steamRatingPercent
          ? parseInt(parsed.steamRatingPercent, 10)
          : null,
        score,
      });
    }

    return items;
  } catch (error) {
    console.error('[CheapShark Provider Error]:', error);
    return [];
  }
}
