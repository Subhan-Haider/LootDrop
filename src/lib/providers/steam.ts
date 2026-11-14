import { GameItem } from '@/types/game';
import { SteamFeaturedItem } from '@/types/provider';
import { calculateDealScore } from '@/lib/scoring';

const USER_AGENT = 'LootOpsApp/1.0 (hello@subhanh.com)';

const VERIFIED_FREE_TO_PLAY_GAMES = [
  {
    id: 730,
    title: 'Counter-Strike 2',
    description: 'Competitive tactical first-person shooter by Valve.',
    rating: 88,
  },
  {
    id: 570,
    title: 'Dota 2',
    description: 'Premier competitive strategy MOBA played by millions.',
    rating: 82,
  },
  {
    id: 1172470,
    title: 'Apex Legends',
    description: 'Character-based battle royale shooter by Respawn Entertainment.',
    rating: 78,
  },
  {
    id: 578080,
    title: 'PUBG: BATTLEGROUNDS',
    description: 'The defining battle royale shooter with tactical squad play.',
    rating: 72,
  },
  {
    id: 230410,
    title: 'Warframe',
    description: 'Sci-fi co-op ninja looter shooter with expansive open worlds.',
    rating: 91,
  },
  {
    id: 1085660,
    title: 'Destiny 2',
    description: 'FPS action MMO with cinematic campaigns and cooperative raids.',
    rating: 79,
  },
  {
    id: 238960,
    title: 'Path of Exile',
    description: 'Dark gritty action RPG with deep skill customization and leagues.',
    rating: 90,
  },
  {
    id: 440,
    title: 'Team Fortress 2',
    description: 'Nine unique character classes in timeless team-based battles.',
    rating: 93,
  },
  {
    id: 2139460,
    title: 'Once Human',
    description: 'Post-apocalyptic open-world multiplayer survival shooter.',
    rating: 75,
  },
  {
    id: 1222670,
    title: 'The Sims 4',
    description: 'Life simulation sandbox where you build dream homes and direct lives.',
    rating: 87,
  },
  {
    id: 2073850,
    title: 'THE FINALS',
    description: 'High-octane game show combat arena with dynamic destruction.',
    rating: 77,
  },
  {
    id: 1240440,
    title: 'Halo Infinite',
    description: 'Iconic arena combat and big team battle multiplayer from 343 Industries.',
    rating: 71,
  },
  {
    id: 2357570,
    title: 'Overwatch 2',
    description: 'Always-on, free-to-play team-based action game set in an optimistic future.',
    rating: 80,
  },
  {
    id: 1997040,
    title: 'MARVEL SNAP',
    description: 'Fast-paced, award-winning collectible card battler with innovative mechanics.',
    rating: 84,
  },
  {
    id: 291550,
    title: 'Brawlhalla',
    description: 'An epic platform fighter supporting up to 8 players online or local.',
    rating: 83,
  },
  {
    id: 1449850,
    title: 'Yu-Gi-Oh! Master Duel',
    description: 'The definitive digital edition of the competitive card game.',
    rating: 78,
  },
  {
    id: 1599340,
    title: 'Lost Ark',
    description: 'Embark on an odyssey in a vast, vibrant world: explore new lands and battle hordes.',
    rating: 74,
  },
  {
    id: 236390,
    title: 'War Thunder',
    description: 'Comprehensive military vehicular combat MMO for aviation, armored vehicles, and naval craft.',
    rating: 81,
  },
  {
    id: 444200,
    title: 'World of Tanks Blitz',
    description: 'Fast-paced, action-packed 7v7 tank combat shooter.',
    rating: 79,
  },
  {
    id: 304930,
    title: 'Unturned',
    description: 'Open world survival sandbox game where you assume the role of a survivor.',
    rating: 90,
  },
  {
    id: 1677740,
    title: 'Stumble Guys',
    description: 'Massive multiplayer party knockout game with up to 32 players online.',
    rating: 82,
  },
  {
    id: 1782210,
    title: 'Crab Game',
    description: 'First-Person Multiplayer game where you fight for the ultimate cash price.',
    rating: 91,
  },
  {
    id: 438100,
    title: 'VRChat',
    description: 'Imagine a world where anything is possible. Join our friendly community.',
    rating: 89,
  },
];

async function resolveGamerPowerUrl(url: string): Promise<string> {
  if (!url || !url.startsWith('https://www.gamerpower.com/open/')) {
    return url;
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const resp = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return resp.url || url;
  } catch {
    return url;
  }
}

  async function verifySteamAppIsGiveaway(appId: string): Promise<{
    isGiveaway: boolean;
    origUSD?: number;
    imageUrl?: string;
    name?: string;
  }> {
    try {
      const res = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us`, {
        headers: { 'User-Agent': USER_AGENT },
        next: { revalidate: 300 },
      });
      if (!res.ok) return { isGiveaway: false };
      const json = await res.json();
      const app = json[appId]?.data;
      if (!app) return { isGiveaway: false };

      const price = app.price_overview;

        // A real 100% off limited-time giveaway on Steam MUST have:
        // 1. A positive regular base price (price.initial > 0)
        // 2. A 100% discount or free final price
        // If price_overview is missing/undefined or initial is 0, it is an ALWAYS-FREE item / permanent free DLC / F2P pack.
        if (!price || !price.initial || price.initial === 0) {
          console.log(`[Steam Verification] App ${appId} ("${app.name}") has no base price (always free / F2P DLC). Excluding from limited-time giveaways.`);
          return { isGiveaway: false };
        }

          // If it's a paid game with less than 100% discount, it's not free
          if (price.final > 0 && price.discount_percent !== 100) {
            console.log(`[Steam Verification] App ${appId} ("${app.name}") is NOT free on Steam. Costs $${(price.final / 100).toFixed(2)}. Excluding.`);
            return { isGiveaway: false };
          }

          // Verified 100% off giveaway
          if (price.discount_percent === 100 || price.final === 0 || price.final_formatted === 'Free') {
            const origUSD = (price.initial || 999) / 100;
            return {
              isGiveaway: true,
              origUSD,
              imageUrl: app.header_image,
              name: app.name,
            };
          }

          return { isGiveaway: false };
        } catch {
          return { isGiveaway: false };
        }
      }

      async function fetchSteamStoreSpecials(): Promise<GameItem[]> {
        const giveaways: GameItem[] = [];
        const nowIso = new Date().toISOString();

        try {
          const searchRes = await fetch(
            'https://store.steampowered.com/search/results/?query=&specials=1&maxprice=free&json=1',
            {
              headers: { 'User-Agent': USER_AGENT },
              next: { revalidate: 300 },
            }
          );

          if (!searchRes.ok) return [];

          const searchData = await searchRes.json();
          const items = searchData.items || [];

          for (const item of items) {
            const appIdMatch = item.logo?.match(/\/apps\/(\d+)\//);
            const appId = appIdMatch ? appIdMatch[1] : null;
            if (!appId) continue;

            let origUSD = 9.99;
            let finalUSD = 0;
            let discountPercent = 100;
            let headerImage = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
            const storeUrl = `https://store.steampowered.com/app/${appId}/`;

            try {
              const detailsRes = await fetch(
                `https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us`,
                {
                  headers: { 'User-Agent': USER_AGENT },
                  next: { revalidate: 300 },
                }
              );
              if (detailsRes.ok) {
                const detailsJson = await detailsRes.json();
                const app = detailsJson[appId]?.data;
                if (app) {
                    // Must have a positive regular base price
                    if (!app.price_overview || !app.price_overview.initial || app.price_overview.initial === 0) {
                      console.log(`[Steam Specials Verification] App ${appId} ("${app.name}") has no base price. Skipping.`);
                      continue;
                    }
                    if (app.price_overview.final > 0 && app.price_overview.discount_percent !== 100) {
                      console.log(`[Steam Specials Verification] App ${appId} ("${app.name}") is not free. Skipping.`);
                      continue;
                    }
                    if (app.header_image) headerImage = app.header_image;
                    origUSD = (app.price_overview.initial || 999) / 100;
                    discountPercent = app.price_overview.discount_percent || 100;
                    finalUSD = 0;
                  }
                }
              } catch {
                // Fallback to defaults
              }

              giveaways.push({
                id: `steam-free-${appId}`,
                title: item.name,
                imageUrl: headerImage,
                storeName: 'Steam',
                storeUrl,
                gameType: 'giveaway',
                originalPrice: origUSD,
                currentPrice: finalUSD,
                currency: 'USD',
                discountPercent,
                promotionStart: null,
                promotionEnd: null,
                historicalLow: 0,
                historicalLowCurrency: 'USD',
                isGiveaway: true,
                isFreeToPlay: false,
                isUpcoming: false,
                isEndingSoon: false,
                lastUpdated: nowIso,
                source: 'steam',
                score: 100,
              });
            }
  } catch (err) {
            console.warn('[Steam Store Specials Search Warning]:', err);
          }

          return giveaways;
        }

export async function fetchSteamPromotions(): Promise<{ giveaways: GameItem[]; deals: GameItem[] }> {
          try {
            const giveaways: GameItem[] = [];
            const deals: GameItem[] = [];
            const nowSec = Math.floor(Date.now() / 1000);
            const nowIso = new Date().toISOString();
            const nowMs = Date.now();

            // 1. Fetch direct 100% off specials directly from Steam Store Search
            const directStoreSpecials = await fetchSteamStoreSpecials();
            giveaways.push(...directStoreSpecials);

            // 2. Fetch featured categories from Steam
            try {
              const res = await fetch('https://store.steampowered.com/api/featuredcategories?cc=us', {
                headers: { 'User-Agent': USER_AGENT },
                next: { revalidate: 300 }, // 5 minutes cache
              });

              if (res.ok) {
                const data = await res.json();
                const specials: SteamFeaturedItem[] = data?.specials?.items || [];

                for (const item of specials) {
                  const origCents = item.original_price ?? null;
                  const finalCents = item.final_price ?? null;

                  if (origCents === null || finalCents === null) continue;

                  const origUSD = origCents / 100;
                  const finalUSD = finalCents / 100;

                  const imageUrl =
                    item.header_image ||
                    item.large_capsule_image ||
                    `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${item.id}/header.jpg`;

                  const storeUrl = `https://store.steampowered.com/app/${item.id}/`;

                  // Check for active giveaway in featured categories
                  if (item.discount_percent === 100 && finalUSD === 0 && origUSD > 0) {
                    if (!item.discount_expiration || item.discount_expiration <= nowSec) continue;

                    const endDateIso = new Date(item.discount_expiration * 1000).toISOString();
                    const isEndingSoon = item.discount_expiration - nowSec <= 48 * 3600;

                    giveaways.push({
                      id: `steam-free-${item.id}`,
                      title: item.name,
                      imageUrl,
                      storeName: 'Steam',
                      storeUrl,
                      gameType: 'giveaway',
                      originalPrice: origUSD,
                      currentPrice: 0,
                      currency: 'USD',
                      discountPercent: 100,
                      promotionStart: null,
                      promotionEnd: endDateIso,
                      historicalLow: 0,
                      historicalLowCurrency: 'USD',
                      isGiveaway: true,
                      isFreeToPlay: false,
                      isUpcoming: false,
                      isEndingSoon,
                      lastUpdated: nowIso,
                      source: 'steam',
                      score: 100,
                    });
                    continue;
                  }

                  // Paid games on sale
                  if (item.discounted && item.discount_percent > 0 && finalUSD > 0) {
                    let endDateIso: string | null = null;
                    let isEndingSoon = false;
                    if (item.discount_expiration && item.discount_expiration > nowSec) {
                      endDateIso = new Date(item.discount_expiration * 1000).toISOString();
                      isEndingSoon = item.discount_expiration - nowSec <= 48 * 3600;
                    }

                    deals.push({
                      id: `steam-deal-${item.id}`,
                      title: item.name,
                      imageUrl,
                      storeName: 'Steam',
                      storeUrl,
                      gameType: 'on-sale',
                      originalPrice: origUSD,
                      currentPrice: finalUSD,
                      currency: 'USD',
                      discountPercent: item.discount_percent,
                      promotionStart: null,
                      promotionEnd: endDateIso,
                      historicalLow: null,
                      historicalLowCurrency: 'USD',
                      isGiveaway: false,
                      isFreeToPlay: false,
                      isUpcoming: false,
                      isEndingSoon,
                      lastUpdated: nowIso,
                      source: 'steam',
                      score: calculateDealScore({
                        isGiveaway: false,
                        isHistoricalLow: false,
                        discountPercent: item.discount_percent,
                        currentPrice: finalUSD,
                        isEndingSoon,
                      }),
                    });
                  }
                }
              }
            } catch (featuredErr) {
              console.warn('[Steam Featured Categories Warning]:', featuredErr);
            }

            // 3. Fetch Active Unexpired Steam Giveaways from verified tracker
            try {
              const gpRes = await fetch('https://www.gamerpower.com/api/giveaways?platform=steam', {
                headers: { 'User-Agent': USER_AGENT },
                next: { revalidate: 300 },
              });
              if (gpRes.ok) {
                const gpData = await gpRes.json();
                const activeItems = (gpData || []).filter((g: any) => {
                  if (g.status !== 'Active') return false;
                  if (g.end_date && g.end_date !== 'N/A') {
                    const endMs = new Date(g.end_date).getTime();
                    if (!isNaN(endMs) && endMs <= nowMs) return false;
                  }
                  const rawTitle = (g.title || '').toLowerCase();
                  const rawDesc = (g.description || '').toLowerCase();
                  if (rawTitle.includes('dungeonloot') || rawDesc.includes('dungeonloot')) {
                    return false;
                  }
                  return true;
                });

                // Parallel resolve redirect URLs and verify direct Steam apps are actually genuine 100% off giveaways
                const resolvedItems = await Promise.all(
                  activeItems.map(async (g: any) => {
                    let resolvedUrl = g.open_giveaway_url || g.open_giveaway || '';
                      if (resolvedUrl.startsWith('https://www.gamerpower.com/open/')) {
                        resolvedUrl = await resolveGamerPowerUrl(resolvedUrl);
                      }

                      const isDirectSteam =
                        resolvedUrl.includes('store.steampowered.com') ||
                      resolvedUrl.includes('steampowered.com/app/');

                      const appIdMatch = resolvedUrl.match(/\/app\/(\d+)\//);
                      const appId = appIdMatch ? appIdMatch[1] : null;

                      // Direct Steam giveaways MUST be verified with Steam's API to have an actual base price and 100% discount.
                      // Always-free DLCs (Two Point Hospital, Dave the Diver, V Rising, 3on3 FreeStyle, etc.) have no base price and are excluded.
                      let isVerifiedGiveaway = true;
                      let verifiedOrigUSD: number | undefined;
                      let verifiedImage: string | undefined;

                          if (isDirectSteam) {
                            if (appId) {
                              const verification = await verifySteamAppIsGiveaway(appId);
                              if (verification.isGiveaway) {
                                isVerifiedGiveaway = true;
                                verifiedOrigUSD = verification.origUSD;
                                verifiedImage = verification.imageUrl;
                              } else {
                                isVerifiedGiveaway = false;
                              }
                            } else {
                              isVerifiedGiveaway = false;
                            }
                          }

                          return { g, resolvedUrl, isDirectSteam, isVerifiedGiveaway, verifiedOrigUSD, verifiedImage };
                        })
                );

                    for (const { g, resolvedUrl, isDirectSteam, isVerifiedGiveaway, verifiedOrigUSD, verifiedImage } of resolvedItems) {
                      // If this is not a verified giveaway (e.g. always-free DLC or paid game), skip it!
                      if (!isVerifiedGiveaway) {
                        continue;
                      }

                      const worth = verifiedOrigUSD || parseFloat(g.worth?.replace(/[^0-9.]/g, '') || '0') || 9.99;
                      const cleanTitle = g.title
                        .replace(/\s*\(Steam\)\s*/gi, ' ')
                        .replace(/\s*Steam\s*Key\s*Giveaway\s*$/gi, '')
                        .replace(/\s*Giveaway\s*$/gi, '')
                        .trim();

                      const isEndingSoon =
                        g.end_date && g.end_date !== 'N/A'
                          ? new Date(g.end_date).getTime() - nowMs <= 48 * 3600 * 1000
                          : false;

                      let storeUrl = resolvedUrl;
                      if (isDirectSteam && !storeUrl.includes('steampowered.com')) {
                        storeUrl = `https://store.steampowered.com/search/?term=${encodeURIComponent(cleanTitle)}`;
                      }

                      // Direct official store giveaway vs. third-party claim (Alienware, LootOps, key giveaways)
                      const storeName = isDirectSteam ? 'Steam' : 'Other';

                      giveaways.push({
                        id: `steam-gp-${g.id}`,
                        title: cleanTitle,
                        description: g.description,
                        imageUrl: verifiedImage || g.image || g.thumbnail,
                        storeName,
                        storeUrl,
                        gameType: 'giveaway',
                        originalPrice: worth,
                        currentPrice: 0,
                        currency: 'USD',
                        discountPercent: 100,
                        promotionStart: g.published_date ? new Date(g.published_date).toISOString() : null,
                        promotionEnd: g.end_date && g.end_date !== 'N/A' ? new Date(g.end_date).toISOString() : null,
                        historicalLow: 0,
                        historicalLowCurrency: 'USD',
                        isGiveaway: true,
                        isFreeToPlay: false,
                        isUpcoming: false,
                        isEndingSoon,
                        lastUpdated: nowIso,
                        source: 'steam',
                        score: isDirectSteam ? 100 : 80,
                      });
                    }
                  }
                } catch (e) {
                  console.warn('[Steam Giveaway Fetch Warning]:', e);
                }

                return { giveaways, deals };
              } catch (error) {
                console.error('[Steam Provider Error]:', error);
                return { giveaways: [], deals: [] };
              }
            }

export function getVerifiedSteamFreeToPlay(): GameItem[] {
  return [];
}

export async function fetchSteamFreeWeekends(): Promise<GameItem[]> {
  const freeWeekends: GameItem[] = [];
  try {
    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1000);
    const nowIso = new Date(nowMs).toISOString();

    // Default expiration: Monday at 18:00 UTC (standard Steam Free Weekend ending time)
    const now = new Date(nowMs);
    const day = now.getUTCDay(); // 0: Sun, 1: Mon, ..., 4: Thu, 5: Fri, 6: Sat
    const daysUntilMonday = day === 0 ? 1 : (8 - day) % 7;
    const endMs = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + (daysUntilMonday === 0 ? 7 : daysUntilMonday),
      18, 0, 0, 0
    );
    const defaultPromotionEnd = new Date(endMs).toISOString();

    // Map of discovered App ID -> optional custom promotion end ISO
    const discoveredAppIds = new Map<string, { endIso?: string }>();

    // ------------------------------------------------------------------------
    // 1. Steam Featured Categories API (Spotlights 0-9 & Event/Franchise Hubs)
    // ------------------------------------------------------------------------
    try {
      const res = await fetch('https://store.steampowered.com/api/featuredcategories?cc=us', {
        headers: { 'User-Agent': USER_AGENT },
        next: { revalidate: 300 },
      });

      if (res.ok) {
        const data = await res.json();
        for (let i = 0; i < 10; i++) {
          const spot = data?.[String(i)];
          if (!spot || !Array.isArray(spot.items)) continue;
          for (const item of spot.items) {
            const name = (item.name || '').toLowerCase();
            const body = (item.body || '').toLowerCase();
            const url = item.url || '';

            // Check if direct app spotlight has free weekend
            if (name.includes('free weekend') || body.includes('play for free') || body.includes('free weekend')) {
              const match = url.match(/\/app\/(\d+)/);
              if (match && match[1] && !discoveredAppIds.has(match[1])) {
                discoveredAppIds.set(match[1], {});
              }
            }

            // Check if spotlight links to a /sale/ hub (e.g. franchise sale with Free Weekend)
            if (url.includes('/sale/')) {
              try {
                const saleRes = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, next: { revalidate: 300 } });
                if (saleRes.ok) {
                  const saleHtml = await saleRes.text();
                  if (saleHtml.toLowerCase().includes('free weekend') || saleHtml.toLowerCase().includes('play for free')) {
                    const decoded = saleHtml.replace(/&quot;/g, '"').replace(/\\"/g, '"');
                    const fwSections = [...decoded.matchAll(/\{[^{}]*?"capsules":\s*(\[[^\]]*?\])[^{}]*?"localized_label":\s*\["([^"]*Free\s*Weekend[^"]*)"/gi)];
                    for (const m of fwSections) {
                      const gameIds = [...m[1].matchAll(/"id":\s*(\d+)/g)].map(c => c[1]);
                      for (const gid of gameIds) {
                        if (!discoveredAppIds.has(gid)) {
                          discoveredAppIds.set(gid, {});
                        }
                      }
                    }
                  }
                }
              } catch (err) {
                console.warn('[Sale Hub Check Error]:', err);
              }
            }
          }
        }
      }
    } catch (err) {
      console.warn('[Steam Featured Categories Fetch Error]:', err);
    }

    // ------------------------------------------------------------------------
    // 2. Steam Homepage Live Dataset (GStoreItemData.AddStoreItemDataSet)
    // ------------------------------------------------------------------------
    try {
      const homeRes = await fetch('https://store.steampowered.com/?cc=us', {
        headers: { 'User-Agent': USER_AGENT },
        next: { revalidate: 300 },
      });
      if (homeRes.ok) {
        const homeHtml = await homeRes.text();
        const marker = 'GStoreItemData.AddStoreItemDataSet(';
        let idx = 0;
        while ((idx = homeHtml.indexOf(marker, idx)) !== -1) {
          const jsonStart = homeHtml.indexOf('{', idx);
          let depth = 0;
          let endIdx = -1;
          for (let i = jsonStart; i < homeHtml.length; i++) {
            if (homeHtml[i] === '{') depth++;
            else if (homeHtml[i] === '}') {
              depth--;
              if (depth === 0) {
                endIdx = i + 1;
                break;
              }
            }
          }
          if (endIdx !== -1) {
            try {
              const dataset = JSON.parse(homeHtml.slice(jsonStart, endIdx));
              const apps = dataset.rgApps || {};
              for (const [appId, app] of Object.entries(apps) as [string, any][]) {
                if (app.free_weekend || (app.free_weekend_status && app.free_weekend_status.toLowerCase().includes('play for free'))) {
                  if (!discoveredAppIds.has(appId)) {
                    discoveredAppIds.set(appId, {});
                  }
                }
              }
            } catch {}
          }
          idx += marker.length;
        }
      }
    } catch (err) {
      console.warn('[Steam Homepage Dataset Error]:', err);
    }

    // ------------------------------------------------------------------------
    // 3. Steam Specials Crawl & Active Partner Event 31 (FreeTrial Discovery)
    // ------------------------------------------------------------------------
    const candidateAppIds: string[] = [];
    for (let page = 1; page <= 5; page++) {
      try {
        const specialsUrl = `https://store.steampowered.com/search/?specials=1&page=${page}&cc=us`;
        const sRes = await fetch(specialsUrl, {
          headers: { 'User-Agent': USER_AGENT },
          next: { revalidate: 300 },
        });
        if (sRes.ok) {
          const sHtml = await sRes.text();
          const rows = [...sHtml.matchAll(/data-ds-appid="(\d+)"/g)].map(m => m[1]);
          for (const aid of rows) {
            if (!discoveredAppIds.has(aid) && !candidateAppIds.includes(aid)) {
              candidateAppIds.push(aid);
            }
          }
        }
      } catch {}
    }

    // Batch check candidate specials against event_type=31 (FreeTrial) in parallel
    const BATCH_SIZE = 20;
    for (let i = 0; i < candidateAppIds.length; i += BATCH_SIZE) {
      const batch = candidateAppIds.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async (appId) => {
          try {
            const evUrl = `https://store.steampowered.com/events/ajaxgetadjacentpartnerevents/?appid=${appId}&count_before=0&count_after=3&event_type_filter=31`;
            const evRes = await fetch(evUrl, {
              headers: { 'User-Agent': USER_AGENT },
              next: { revalidate: 300 },
            });
            if (evRes.ok) {
              const evData = await evRes.json();
              if (Array.isArray(evData.events)) {
                for (const ev of evData.events) {
                  if (ev.event_type === 31) {
                    const start = ev.rtime32_start_time || 0;
                    const end = ev.rtime32_end_time || 0;
                    if (nowSec >= start && nowSec < end) {
                      const endIso = new Date(end * 1000).toISOString();
                      discoveredAppIds.set(appId, { endIso });
                    }
                  }
                }
              }
            }
          } catch {}
        })
      );
    }

    // ------------------------------------------------------------------------
    // 4. Fetch Details & Price Overview for all discovered Free Weekend apps
    // ------------------------------------------------------------------------
    for (const [appId, meta] of discoveredAppIds.entries()) {
      try {
        const appRes = await fetch(`https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us`, {
          headers: { 'User-Agent': USER_AGENT },
          next: { revalidate: 300 },
        });
        if (!appRes.ok) continue;
        const appJson = await appRes.json();
        const appData = appJson?.[appId]?.data;
        if (!appData) continue;
        if (appData.type && appData.type !== 'game') continue;

        const title = appData.name || 'Free Weekend Game';
        const origCents = appData.price_overview?.initial ?? null;
        const origUSD = origCents !== null ? origCents / 100 : 39.99;
        const imageUrl = appData.header_image || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
        const storeUrl = `https://store.steampowered.com/app/${appId}/`;

        const promotionEnd = meta.endIso || defaultPromotionEnd;
        const endMsFinal = new Date(promotionEnd).getTime();
        const isEndingSoon = (endMsFinal - nowMs) <= 48 * 3600 * 1000;

        freeWeekends.push({
          id: `steam-fw-${appId}`,
          title,
          description: appData.short_description || `Play ${title} for free this weekend on Steam!`,
          imageUrl,
          storeName: 'Steam',
          storeUrl,
          gameType: 'free-to-play',
          originalPrice: origUSD,
          currentPrice: 0,
          currency: 'USD',
          discountPercent: 100,
          promotionStart: new Date(nowMs - 24 * 3600 * 1000).toISOString(),
          promotionEnd,
          historicalLow: 0,
          historicalLowCurrency: 'USD',
          isGiveaway: false,
          isFreeToPlay: true,
          isUpcoming: false,
          isEndingSoon,
          lastUpdated: nowIso,
          source: 'steam',
          score: 95,
        });
      } catch (err) {
        console.warn(`[Steam Free Weekend] Error fetching details for app ${appId}:`, err);
      }
    }
  } catch (err) {
    console.warn('[Steam Free Weekend Fetch Warning]:', err);
  }
  return freeWeekends;
}
