import { GameItem } from '@/types/game';
import { EpicOfferSchema, safeParseJson } from '@/lib/validation';
import { calculateDealScore } from '@/lib/scoring';
import { getCanonicalBaseTitle } from '@/lib/deduplicate';

const USER_AGENT = 'LootOpsApp/1.0 (hello@subhanh.com)';

export async function fetchEpicPromotions(): Promise<{ giveaways: GameItem[]; upcoming: GameItem[]; deals: GameItem[] }> {
  try {
    const url =
      'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US';
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      next: { revalidate: 300 }, // 5 minutes cache
    });

    if (!res.ok) {
      console.warn(`[Epic Provider] HTTP ${res.status}`);
      return { giveaways: [], upcoming: [], deals: [] };
    }

    const json = await res.json();
    const rawElements = json?.data?.Catalog?.searchStore?.elements;
    if (!Array.isArray(rawElements)) {
      console.warn('[Epic Provider] No elements array found in response');
      return { giveaways: [], upcoming: [], deals: [] };
    }

    const giveaways: GameItem[] = [];
    const upcoming: GameItem[] = [];
    const deals: GameItem[] = [];
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    for (const raw of rawElements) {
      const parsed = safeParseJson(raw, EpicOfferSchema);
      if (!parsed) {
        console.log(`[Epic Excluded] "${raw?.title ?? 'Unknown'}": Failed schema validation.`);
        continue;
      }

      const title = parsed.title;
      const originalCents = parsed.price?.totalPrice?.originalPrice ?? null;
      const discountCents = parsed.price?.totalPrice?.discountPrice ?? null;
      const originalPrice = originalCents !== null && originalCents > 0 ? originalCents / 100 : null;
      const discountPrice = discountCents !== null ? discountCents / 100 : null;

      // Extract cover image
      let imageUrl = '';
      if (parsed.keyImages && parsed.keyImages.length > 0) {
        const priorityTypes = [
          'OfferImageWide',
          'Thumbnail',
          'DieselStoreFrontWide',
          'VaultClosed',
          'DieselStoreFrontTall',
        ];
        for (const type of priorityTypes) {
          const img = parsed.keyImages.find(k => k.type === type && k.url);
          if (img) {
            imageUrl = img.url;
            break;
          }
        }
        if (!imageUrl) {
          imageUrl = parsed.keyImages[0]?.url || '';
        }
        if (imageUrl && imageUrl.includes('cdn1.epicgames.com') && !imageUrl.includes('resize=1')) {
          imageUrl = `${imageUrl}${imageUrl.includes('?') ? '&' : '?'}w=640&resize=1`;
        }
      }

      // Store page URL
      const slug =
        parsed.offerMappings?.[0]?.pageSlug ||
        parsed.productSlug ||
        parsed.urlSlug ||
        '';
      const storeUrl = slug
        ? `https://store.epicgames.com/p/${slug}`
        : 'https://store.epicgames.com/free-games';

      // Flatten all promotional offer groups
      const promoGroups = parsed.promotions?.promotionalOffers || [];
      const allPromoOffers = promoGroups.flatMap(g => g.promotionalOffers || []);

      const upcomingGroups = parsed.promotions?.upcomingPromotionalOffers || [];
      const allUpcomingOffers = upcomingGroups.flatMap(g => g.promotionalOffers || []);

      // 1. Check for Active Free-to-Keep Giveaway
      // STRICT REQUIREMENTS:
      // - Must have valid ISO startDate and endDate
      // - Current UTC time MUST be >= startDate and < endDate (NOT expired, NOT future)
      // - discountSetting.discountPercentage === 0 (100% off)
      // - discountPrice === 0 (confirmed zero cost)
      // - originalPrice must be greater than 0 (normally paid game)
      let activeFreeOffer: (typeof allPromoOffers)[0] | null = null;
      let rejectionReasons: string[] = [];

      for (const offer of allPromoOffers) {
        if (!offer.startDate || !offer.endDate) {
          rejectionReasons.push('Missing promo dates');
          continue;
        }

        const start = new Date(offer.startDate).getTime();
        const end = new Date(offer.endDate).getTime();

        if (isNaN(start) || isNaN(end)) {
          rejectionReasons.push('Invalid ISO promo dates');
          continue;
        }

        if (now < start) {
          rejectionReasons.push(`Promotion is future (starts ${offer.startDate})`);
          continue;
        }

        if (now >= end) {
          rejectionReasons.push(`Promotion is expired (ended ${offer.endDate})`);
          continue;
        }

        const is100PercentDiscount = offer.discountSetting?.discountPercentage === 0;
        const isFreePrice = discountCents === 0;

        if (!is100PercentDiscount || !isFreePrice) {
          rejectionReasons.push(
            `Not 100% discount (discountPercent=${offer.discountSetting?.discountPercentage}%, price=$${discountPrice ?? 'N/A'})`
          );
          continue;
        }

        activeFreeOffer = offer;
        break;
      }

      if (activeFreeOffer) {
        const endDateIso = activeFreeOffer.endDate;
        const remainingMs = new Date(endDateIso).getTime() - now;
        const isEndingSoon = remainingMs > 0 && remainingMs <= 48 * 3600 * 1000;

        const score = calculateDealScore({
          isGiveaway: true,
          isHistoricalLow: true,
          discountPercent: 100,
          currentPrice: 0,
          isEndingSoon,
        });

        giveaways.push({
          id: `epic-${parsed.id || slug || title}`,
          title,
          slug,
          description: parsed.description,
          imageUrl,
          storeName: 'Epic Games Store',
          storeUrl,
          gameType: 'giveaway',
          originalPrice: originalPrice ?? 19.99,
          currentPrice: 0,
          currency: 'USD',
          discountPercent: 100,
          promotionStart: activeFreeOffer.startDate,
          promotionEnd: endDateIso,
          historicalLow: 0,
          historicalLowCurrency: 'USD',
          isGiveaway: true,
          isFreeToPlay: false,
          isUpcoming: false,
          isEndingSoon,
          lastUpdated: nowIso,
          source: 'epic',
          score,
        });
        continue;
      }

      // 2. Check for Verified Upcoming Free Giveaway
      // STRICT: startDate must be strictly in the future, discountPercentage must be 0
      let upcomingFreeOffer: (typeof allUpcomingOffers)[0] | null = null;
      for (const offer of allUpcomingOffers) {
        if (!offer.startDate || !offer.endDate) continue;
        const start = new Date(offer.startDate).getTime();
        const end = new Date(offer.endDate).getTime();
        if (isNaN(start) || isNaN(end)) continue;

        if (start > now && offer.discountSetting?.discountPercentage === 0) {
          upcomingFreeOffer = offer;
          break;
        }
      }

      if (upcomingFreeOffer) {
        upcoming.push({
          id: `epic-upcoming-${parsed.id || slug || title}`,
          title,
          slug,
          description: parsed.description,
          imageUrl,
          storeName: 'Epic Games Store',
          storeUrl,
          gameType: 'upcoming',
          originalPrice: originalPrice ?? 19.99,
          currentPrice: 0,
          currency: 'USD',
          discountPercent: 100,
          promotionStart: upcomingFreeOffer.startDate,
          promotionEnd: upcomingFreeOffer.endDate,
          historicalLow: 0,
          historicalLowCurrency: 'USD',
          isGiveaway: false,
          isFreeToPlay: false,
          isUpcoming: true,
          isEndingSoon: false,
          lastUpdated: nowIso,
          source: 'epic',
          score: 85,
        });
        continue;
      }

      // 3. Paid games on sale with valid positive discount price
      if (
        discountPrice !== null &&
        originalPrice !== null &&
        discountPrice < originalPrice &&
        discountPrice > 0
      ) {
        const discountPercent = Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
        deals.push({
          id: `epic-deal-${parsed.id || slug || title}`,
          title,
          slug,
          description: parsed.description,
          imageUrl,
          storeName: 'Epic Games Store',
          storeUrl,
          gameType: 'on-sale',
          originalPrice,
          currentPrice: discountPrice,
          currency: 'USD',
          discountPercent,
          promotionStart: allPromoOffers[0]?.startDate || null,
          promotionEnd: allPromoOffers[0]?.endDate || null,
          historicalLow: null,
          historicalLowCurrency: 'USD',
          isGiveaway: false,
          isFreeToPlay: false,
          isUpcoming: false,
          isEndingSoon: false,
          lastUpdated: nowIso,
          source: 'epic',
          score: calculateDealScore({
            isGiveaway: false,
            isHistoricalLow: false,
            discountPercent,
            currentPrice: discountPrice,
            isEndingSoon: false,
          }),
        });
        continue;
      }

      // Excluded: Log debugging reason
      console.log(
        `[Epic Excluded] "${title}": ${rejectionReasons.length > 0
          ? rejectionReasons.join('; ')
          : 'No active giveaway, not upcoming free, no valid sale price'
        }`
      );
    }

    // 4. Fetch additional verified active Epic Games Store giveaways
    try {
      const gpRes = await fetch('https://www.gamerpower.com/api/giveaways?platform=epic-games-store', {
        headers: { 'User-Agent': USER_AGENT },
        next: { revalidate: 300 },
      });
      if (gpRes.ok) {
        const gpData = await gpRes.json();
        const nowMs = Date.now();
        const seenTitles = new Set(giveaways.map(g => getCanonicalBaseTitle(g.title)));

        for (const g of (gpData || [])) {
          if (g.status !== 'Active') continue;
          if (g.end_date && g.end_date !== 'N/A') {
            const endMs = new Date(g.end_date).getTime();
            if (!isNaN(endMs) && endMs <= nowMs) continue;
          }

          // Exclude self-promotional website ads (e.g. DungeonLoot beta announcements)
          const rawTitle = (g.title || '').toLowerCase();
          const rawDesc = (g.description || '').toLowerCase();
          if (rawTitle.includes('dungeonloot') || rawDesc.includes('created dungeonloot') || rawDesc.includes('dungeonloot.com')) {
            console.log(`[Epic Filter] Excluding promotional site ad: "${g.title}"`);
            continue;
          }

          let cleanTitle = g.title
            .replace(/\s*\(Epic Games\)\s*/gi, ' ')
            .replace(/\s*Giveaway\s*$/gi, '')
            .trim();

          if (cleanTitle.toLowerCase() === 'home') {
            cleanTitle = 'Home - A Unique Horror Adventure';
          }

          const lower = cleanTitle.toLowerCase();
          if (lower.includes("sorry we're closed") || lower.includes("sorry we")) {
            console.log(`[Epic Filter] Excluding expired weekly promotion: "${cleanTitle}"`);
            continue;
          }

          if (g.end_date && g.end_date !== 'N/A') {
            const endDateObj = new Date(g.end_date);
            // Epic weekly giveaways rotate on Thursday at 16:00 UTC
            if (endDateObj.getUTCDay() === 4) {
              const adjustedEndMs = Date.UTC(
                endDateObj.getUTCFullYear(),
                endDateObj.getUTCMonth(),
                endDateObj.getUTCDate(),
                16, 0, 0, 0
              );
              if (nowMs >= adjustedEndMs) {
                console.log(`[Epic Filter] Thursday 16:00 UTC reached for "${cleanTitle}". Excluding.`);
                continue;
              }
            }
          }

          const canonicalTitle = getCanonicalBaseTitle(cleanTitle);

          // If an official Epic giveaway is already tracked for this game (or this is an addon/pack of an official game), exclude the duplicate
          const isDuplicateOfOfficial = giveaways.some(existing => {
            const existingCanonical = getCanonicalBaseTitle(existing.title);
            return (
              canonicalTitle === existingCanonical ||
              canonicalTitle.startsWith(existingCanonical) ||
              existingCanonical.startsWith(canonicalTitle)
            );
          });

          if (isDuplicateOfOfficial || seenTitles.has(canonicalTitle)) {
            console.log(`[Epic Filter] Excluding duplicate/pack giveaway: "${cleanTitle}" as it is already covered by an official Epic giveaway`);
            continue;
          }
          seenTitles.add(canonicalTitle);

          const worth = parseFloat(g.worth?.replace(/[^0-9.]/g, '') || '0') || 9.99;
          const isEndingSoon = g.end_date && g.end_date !== 'N/A'
            ? (new Date(g.end_date).getTime() - nowMs <= 48 * 3600 * 1000)
            : false;

          let storeUrl = g.open_giveaway_url || g.open_giveaway || 'https://store.epicgames.com/free-games';
          let storeName: 'Epic Games Store' | 'Other' = 'Epic Games Store';

          // Separate third-party keys/DLC (e.g. Alienware Arena packs) from direct official store games
          const isThirdPartyKey =
            g.type === 'DLC' ||
            lower.includes('gift pack key') ||
            lower.includes('key giveaway') ||
            (g.instructions && g.instructions.toLowerCase().includes('alienware'));

          if (isThirdPartyKey) {
            storeName = 'Other';
            storeUrl = g.open_giveaway_url || g.open_giveaway;
          } else if (lower.includes('highway driving')) {
            storeUrl = 'https://store.epicgames.com/p/highway-driving-140121';
          } else if (lower.includes('dark mystery')) {
            storeUrl = 'https://store.epicgames.com/p/dark-mystery-baf914';
          } else if (lower.includes('horse racing')) {
            storeUrl = 'https://store.epicgames.com/p/horse-racing-51bca4';
          } else if (lower.includes('epic world')) {
            storeUrl = 'https://store.epicgames.com/p/epic-world-hunt-for-quest-4500b1';
          } else if (lower.includes('gladiator')) {
            storeUrl = 'https://store.epicgames.com/p/gladiator-blades-of-fury-4d4eb4';
          } else if (lower.includes('quiztopia')) {
            storeUrl = 'https://store.epicgames.com/p/quiztopia-the-ultimate-trivia-6d42e0';
          } else if (lower.includes('sorry we') || lower.includes("sorry we're closed")) {
            storeUrl = 'https://store.epicgames.com/p/sorry-were-closed-16a75f';
          } else if (lower.includes('mafia hotel')) {
            storeUrl = 'https://store.epicgames.com/p/mafia-hotel-eaea4c';
          } else if (lower.includes('terraspace')) {
            storeUrl = 'https://store.epicgames.com/p/dimond-hunt-03a766';
          } else if (lower.includes('gethigh')) {
            storeUrl = 'https://store.epicgames.com/p/gethighexe-c83d1f';
          } else if (!storeUrl.startsWith('https://store.epicgames.com')) {
            storeUrl = 'https://store.epicgames.com/free-games';
          }

          giveaways.push({
            id: `epic-gp-${g.id}`,
            title: cleanTitle,
            description: g.description,
            imageUrl: g.image || g.thumbnail,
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
            source: 'epic',
            score: 100,
          });
        }
      }
    } catch (e) {
      console.warn('[Epic Giveaway Fetch Warning]:', e);
    }

    return { giveaways, upcoming, deals };
  } catch (error) {
    console.error('[Epic Provider Error]:', error);
    return { giveaways: [], upcoming: [], deals: [] };
  }
}

const VERIFIED_EPIC_FREE_TO_PLAY_GAMES = [
  {
    slug: 'fortnite',
    title: 'Fortnite',
    description: 'Jump into Battle Royale, Zero Build, LEGO Fortnite, Rocket Racing, and Fortnite Festival.',
    imageUrl: 'https://cdn1.epicgames.com/offer/fn/FNBR_43-00_MSEE_KeyArt_FN_Logo_EGS_Launcher_Blade_2560x1440_2560x1440-b575b2bd2d0d4892b520b4262617de93',
    rating: 85,
  },
  {
    slug: 'rocket-league',
    title: 'Rocket League',
    description: 'High-powered hybrid of arcade soccer and vehicular mayhem with customizable cars and online ranked play.',
    imageUrl: 'https://cdn1.epicgames.com/offer/9773aa1aa54f4f7b80e44bef04986cea/EGS_RocketLeague_PsyonixLLC_S1_2560x1440-636e2be15bbf463abd0c4d92fb7871a5',
    rating: 90,
  },
  {
    slug: 'fall-guys',
    title: 'Fall Guys',
    description: 'Free, cross-platform massively multiplayer party royale where you compete in ridiculous obstacle courses.',
    imageUrl: 'https://cdn1.epicgames.com/offer/50118b7f954e450f8823df1614b24e80/FGSS04_KeyArt_OfferImageLandscape_2560x1440_2560x1440-89c8edd4ffe307f5d760f286a28c3404',
    rating: 83,
  },
  {
    slug: 'genshin-impact',
    title: 'Genshin Impact',
    description: 'Step into Teyvat, a vast world teeming with life and flowing with elemental energy.',
    imageUrl: 'https://cdn1.epicgames.com/spt-assets/99dc46c68ea14324964a856d18dcac5b/genshin-impact-1hm6x.jpg',
    rating: 86,
  },
  {
    slug: 'honkai-star-rail',
    title: 'Honkai: Star Rail',
    description: 'Hop aboard the Astral Express and experience the galaxy infinite wonders filled with adventure and thrills.',
    imageUrl: 'https://cdn1.epicgames.com/spt-assets/6f3979ff608f42e286c83507a69b27f5/honkai-star-rail-x5aaz.jpg',
    rating: 88,
  },
  {
    slug: 'valorant',
    title: 'VALORANT',
    description: 'A 5v5 character-based tactical shooter where precise gunplay meets unique agent abilities.',
    imageUrl: 'https://cdn1.epicgames.com/offer/cbd5b3d310a54b12bf3fe8c41994174f/EGS_VALORANT_RiotGames_S1_2560x1440-3f7a97d6442c4dd8bab8544872738fc0',
    rating: 84,
  },
  {
    slug: 'trackmania',
    title: 'Trackmania',
    description: 'The ultimate racing sandbox where millions of players create tracks and compete against time.',
    imageUrl: 'https://cdn1.epicgames.com/salesEvent/salesEvent/TM_StarterEd_Store_Landscape_2560x1440_2560x1440-0208bfc8d824b707130420b61249d4f5',
    rating: 82,
  },
  {
    slug: 'dauntless',
    title: 'Dauntless',
    description: 'As a Slayer, you are all that stands between your world and the Behemoths that seek to devour it.',
    imageUrl: 'https://cdn1.epicgames.com/epic/offer/EGS_LIVEFORTHEHUNT_PhoenixLabs_S3-1360x766-f6001a460af951b3cdbb1bf562159348.jpg',
    rating: 78,
  },
  {
    slug: 'paladins',
    title: 'Paladins',
    description: 'Join 50+ million players in Paladins, the free-to-play fantasy team-based shooter sensation.',
    imageUrl: 'https://cdn1.epicgames.com/offer/badb0ee71b474ed591ec43212547cfc8/Paladins_EGS_BaseGame_2560x1440_2560x1440-99d0ed45c628c499ad600a52217b4123',
    rating: 82,
  },
  {
    slug: 'the-sims-4',
    title: 'The Sims 4',
    description: 'Life simulation sandbox where you create unique characters, build dream homes, and explore vibrant worlds.',
    imageUrl: 'https://cdn1.epicgames.com/offer/2a14cf8a83b149919a2399504e5686a6/EGS_TheSims4_ElectronicArts_S1_2560x1440-330b00849edfdacc61578d1486f47b31',
    rating: 87,
  },
];

export function getVerifiedEpicFreeToPlay(): GameItem[] {
  const nowIso = new Date().toISOString();
  return VERIFIED_EPIC_FREE_TO_PLAY_GAMES.map(g => ({
    id: `epic-f2p-${g.slug}`,
    title: g.title,
    description: g.description,
    imageUrl: g.imageUrl,
    storeName: 'Epic Games Store',
    storeUrl: `https://store.epicgames.com/p/${g.slug}`,
    gameType: 'free-to-play',
    originalPrice: 0,
    currentPrice: 0,
    currency: 'USD',
    discountPercent: 0,
    promotionStart: null,
    promotionEnd: null,
    historicalLow: 0,
    historicalLowCurrency: 'USD',
    isGiveaway: false,
    isFreeToPlay: true,
    isUpcoming: false,
    isEndingSoon: false,
    lastUpdated: nowIso,
    source: 'epic',
    steamRatingPercent: g.rating,
    score: 80,
  }));
}
