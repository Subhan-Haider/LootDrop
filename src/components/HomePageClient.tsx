'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { GameCard } from '@/components/GameCard';
import { GameGrid } from '@/components/GameGrid';
import { SearchBar } from '@/components/SearchBar';
import { LoadingSkeleton, HomePageSkeleton } from '@/components/LoadingSkeleton';
import { ErrorMessage } from '@/components/ErrorMessage';
import { EmptyState } from '@/components/EmptyState';
import { BrowserExtensionsSection } from '@/components/BrowserExtensions';
import { optimizeImageUrl } from '@/lib/cdn';
import { useGamesData } from '@/lib/hooks/useGamesData';
import { getCanonicalBaseTitle, isSameStoreOffer } from '@/lib/deduplicate';
import { GamesDataResponse, GameItem } from '@/types/game';
import {
  Gift,
  Flame,
  Percent,
  Clock,
  ArrowRight,
  ExternalLink,
  Gamepad2,
} from 'lucide-react';

interface HomePageClientProps {
  initialData?: GamesDataResponse;
  children?: React.ReactNode;
}

export default function HomePageClient({ initialData, children }: HomePageClientProps) {
  const { data, loading, error, isRefreshing, refresh } = useGamesData(initialData);
  const [searchQuery, setSearchQuery] = useState('');

  const [currentTime, setCurrentTime] = useState<number | null>(null);
  useEffect(() => {
    setCurrentTime(Date.now());
  }, []);

  // Helper to ensure expired promotions are never shown even from stale cache
  const isItemActive = (item: any) => {
    if (currentTime && item.isGiveaway && item.promotionEnd) {
      const end = new Date(item.promotionEnd).getTime();
      if (!isNaN(end) && currentTime >= end) return false;
    }
    return true;
  };

  // 1. Featured Free Game (prioritize direct official weekly giveaways like Epic/Steam, highest value/score)
  const featuredFreeGame = useMemo(() => {
    if (!data?.items) return null;
    const activeGiveaways = data.items.filter(i => i.isGiveaway && isItemActive(i));
    if (activeGiveaways.length === 0) return null;

    return [...activeGiveaways].sort((a, b) => {
      // Direct official store giveaways (Epic weekly, Steam direct) take top priority over third-party feeds
      const aDirect = (a.storeName === 'Epic Games Store' || a.storeName === 'Steam' || a.storeName === 'GOG') && !a.id.includes('-gp-') ? 2 : (a.storeName !== 'Other' ? 1 : 0);
      const bDirect = (b.storeName === 'Epic Games Store' || b.storeName === 'Steam' || b.storeName === 'GOG') && !b.id.includes('-gp-') ? 2 : (b.storeName !== 'Other' ? 1 : 0);
      if (aDirect !== bDirect) return bDirect - aDirect;

      // Highest retail price first (e.g. .99 game before  / DLC packs)
      const priceDiff = (b.originalPrice || 0) - (a.originalPrice || 0);
      if (Math.abs(priceDiff) > 0.01) return priceDiff;

      // Newest promotion start time
      const startA = a.promotionStart ? new Date(a.promotionStart).getTime() : 0;
      const startB = b.promotionStart ? new Date(b.promotionStart).getTime() : 0;
      if (startA !== startB) return startB - startA;

      return (b.score ?? 0) - (a.score ?? 0);
    })[0] || null;
  }, [data]);

  // 2. Free Games Right Now (guaranteed 4 completely unique games, no duplicates of featured or each other)
  const freeGamesRightNow = useMemo(() => {
    if (!data?.items) return [];

    const featuredBase = featuredFreeGame ? getCanonicalBaseTitle(featuredFreeGame.title) : null;
    const seenCanonical = new Set<string>();
    if (featuredBase) seenCanonical.add(featuredBase);

    const candidates = data.items
      .filter(i => i.isGiveaway && isItemActive(i) && i.id !== featuredFreeGame?.id)
      .sort((a, b) => {
        const aDirect = (a.storeName === 'Epic Games Store' || a.storeName === 'Steam' || a.storeName === 'GOG') && !a.id.includes('-gp-') ? 2 : (a.storeName !== 'Other' ? 1 : 0);
        const bDirect = (b.storeName === 'Epic Games Store' || b.storeName === 'Steam' || b.storeName === 'GOG') && !b.id.includes('-gp-') ? 2 : (b.storeName !== 'Other' ? 1 : 0);
        if (aDirect !== bDirect) return bDirect - aDirect;

        const priceDiff = (b.originalPrice || 0) - (a.originalPrice || 0);
        if (Math.abs(priceDiff) > 0.01) return priceDiff;

        const startA = a.promotionStart ? new Date(a.promotionStart).getTime() : 0;
        const startB = b.promotionStart ? new Date(b.promotionStart).getTime() : 0;
        if (startA !== startB) return startB - startA;

        return (b.score ?? 0) - (a.score ?? 0);
      });

    const uniqueGames: GameItem[] = [];
    for (const item of candidates) {
      const canonical = getCanonicalBaseTitle(item.title);
      if (seenCanonical.has(canonical)) continue;
      if (featuredFreeGame && isSameStoreOffer(featuredFreeGame, item)) continue;
      if (
        featuredFreeGame &&
        featuredBase &&
        (canonical.startsWith(featuredBase) ||
          featuredBase.startsWith(canonical) ||
          (canonical.length >= 10 && featuredBase.length >= 10 && (canonical.includes(featuredBase) || featuredBase.includes(canonical))) ||
          (item.imageUrl && featuredFreeGame.imageUrl && item.imageUrl === featuredFreeGame.imageUrl))
      ) {
        continue;
      }
      if (
        Array.from(seenCanonical).some(
          seen =>
            canonical.startsWith(seen) ||
            seen.startsWith(canonical) ||
            (canonical.length >= 10 && seen.length >= 10 && (canonical.includes(seen) || seen.includes(canonical)))
        ) ||
        uniqueGames.some(
          existing =>
            isSameStoreOffer(existing, item) ||
            (item.imageUrl && existing.imageUrl && item.imageUrl === existing.imageUrl)
        )
      ) {
        continue;
      }

      seenCanonical.add(canonical);
      uniqueGames.push(item);
      if (uniqueGames.length >= 4) break;
    }
    return uniqueGames;
  }, [data, featuredFreeGame]);

  // 3. Limited-Time Free-to-Play Games (Free Weekends)
  const freeToPlayGames = useMemo(() => {
    if (!data?.items) return [];
    return data.items
      .filter(i => i.isFreeToPlay)
      .sort((a, b) => (b.originalPrice || 0) - (a.originalPrice || 0))
      .slice(0, 8);
  }, [data]);

  // 4. Best Deals Today (highest score / best value)
  const bestDealsToday = useMemo(() => {
    if (!data?.items) return [];
    return data.items
      .filter(i => i.gameType === 'on-sale' || i.gameType === 'deal' || (!i.isGiveaway && !i.isFreeToPlay && !i.isUpcoming))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [data]);

  // 4. Biggest Discounts (sorted by discount % descending)
  const biggestDiscounts = useMemo(() => {
    if (!data?.items) return [];
    return data.items
      .filter(i => (i.gameType === 'on-sale' || i.gameType === 'deal' || (!i.isGiveaway && !i.isFreeToPlay && !i.isUpcoming)) && (i.discountPercent ?? 0) > 0)
      .sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))
      .slice(0, 4);
  }, [data]);

  // 5. Ending Soon (promotions ending within 48h)
  const endingSoonGames = useMemo(() => {
    if (!data?.items) return [];
    return data.items
      .filter(i => i.isEndingSoon && i.promotionEnd)
      .sort((a, b) => {
        const timeA = a.promotionEnd ? new Date(a.promotionEnd).getTime() : Infinity;
        const timeB = b.promotionEnd ? new Date(b.promotionEnd).getTime() : Infinity;
        return timeA - timeB;
      })
      .slice(0, 4);
  }, [data]);

  // Search filtered results
  const searchResults = useMemo(() => {
    if (!searchQuery.trim() || !data?.items) return [];
    const q = searchQuery.toLowerCase().trim();
    return data.items.filter(item =>
      item.title.toLowerCase().includes(q) || item.storeName.toLowerCase().includes(q)
    );
  }, [searchQuery, data]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF8]" suppressHydrationWarning>
      <Header
        lastUpdated={data?.lastUpdated}
        onRefresh={refresh}
        isRefreshing={isRefreshing}
      />

      {/* Hero Section */}
      <section className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_50%_-20%,#e5f5e9_0%,#ffffff_58%,#f8faf7_100%)] border-b border-[#E4EAE3] py-14 sm:py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto h-px max-w-5xl bg-gradient-to-r from-transparent via-[#B8D9C1] to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="max-w-3xl mx-auto space-y-4">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#17211B] tracking-[-0.045em] leading-[1.04]">
              Your Next Game Might Be Free.
            </h1>
            <p className="text-base sm:text-lg text-[#68736B] max-w-2xl mx-auto leading-relaxed">
              Discover 100% free PC games, limited-time Steam giveaways, Epic Games Store freebies, and verified PC deals across authorized digital storefronts.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/free-games"
              className="inline-flex items-center justify-center px-6 py-3 min-h-[48px] rounded-xl font-bold text-sm bg-[#15803D] hover:bg-[#166534] active:scale-[0.98] text-white shadow-[0_5px_14px_rgba(21,128,61,0.20)] transition-all focus-visible:outline-2 focus-visible:outline-[#15803D]"
            >
              <span>Explore Free Games</span>
            </Link>
            <Link
              href="/deals"
              className="inline-flex items-center justify-center px-6 py-3 min-h-[48px] rounded-xl font-bold text-sm bg-white/90 hover:bg-white active:scale-[0.98] text-[#17211B] border border-[#E4EAE3] shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-[#15803D]"
            >
              <span>Find Best Deals</span>
            </Link>
          </div>

          <div className="max-w-md mx-auto pt-2">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search for free games or discounts (e.g. Cyberpunk, Witcher)..."
            />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {loading && <HomePageSkeleton />}

        {error && !loading && (
          <ErrorMessage message={error} onRetry={() => refresh()} />
        )}

        {/* Search Results */}
        {searchQuery.trim() && !loading && (
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
              <h2 className="text-xl font-bold text-[#17211B]">
                Search Results for &quot;{searchQuery}&quot;
              </h2>
              <span className="text-xs text-[#68736B]">
                {searchResults.length} matching {searchResults.length === 1 ? 'game' : 'games'}
              </span>
            </div>

            {searchResults.length === 0 ? (
              <EmptyState
                title={`No games found matching "${searchQuery}"`}
                description="Try another game title or store keyword."
                actionText="Clear Search"
                onAction={() => setSearchQuery('')}
              />
            ) : (
              <GameGrid games={searchResults} />
            )}
          </section>
        )}

        {/* 3. Featured Free Game */}
        {!searchQuery.trim() && !loading && (
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
              <div className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#15803D]" />
                <h2 className="text-xl font-bold text-[#17211B]">
                  Featured Free Giveaway
                </h2>
              </div>
              <Link
                href="/free-games"
                className="text-xs sm:text-sm font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
              >
                <span>View All Free Games</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {featuredFreeGame ? (
              <div className="rounded-lg bg-white border border-[#E5EAE5] p-4 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="aspect-[16/9] w-full rounded-md overflow-hidden bg-[#F1F5F1]">
                  <img
                    src={optimizeImageUrl(featuredFreeGame.imageUrl, 640)}
                    alt={featuredFreeGame.title}
                    fetchPriority="high"
                    decoding="async"
                    width={640}
                    height={360}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="md:col-span-2 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]">
                      Free to Keep
                    </span>
                    <span className="text-xs text-[#68736B] font-semibold">
                      {featuredFreeGame.storeName}
                    </span>
                  </div>
                  <h3 className="text-2xl font-black text-[#17211B]">
                    {featuredFreeGame.title}
                  </h3>
                  {featuredFreeGame.description && (
                    <p className="text-sm text-[#68736B] line-clamp-2">
                      {featuredFreeGame.description}
                    </p>
                  )}
                  <div className="pt-2 flex items-center gap-4">
                    <a
                      href={featuredFreeGame.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 min-h-[44px] rounded-lg font-bold text-sm bg-[#15803D] hover:bg-[#166534] active:scale-[0.98] text-white shadow-xs transition-all focus-visible:outline-2 focus-visible:outline-[#15803D]"
                    >
                      <span>Claim Free Game</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-lg bg-white border border-[#E5EAE5] text-center text-sm text-[#68736B]">
                No limited-time giveaway is live right now. Explore always-free games on our Free Games page.
              </div>
            )}
          </section>
        )}

        {/* 4. Free Games Right Now */}
        {!searchQuery.trim() && !loading && freeGamesRightNow.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
              <div className="flex items-center gap-2">
                <Gift className="w-5 h-5 text-[#15803D]" />
                <h2 className="text-xl font-bold text-[#17211B]">
                  Free Games Right Now
                </h2>
              </div>
              <Link
                href="/free-games"
                className="text-xs sm:text-sm font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
              >
                <span>View All Free Games</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {freeGamesRightNow.map(game => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          </section>
        )}

        {/* Limited-Time Free to Play (Free Weekends) */}
        {!searchQuery.trim() && !loading && freeToPlayGames.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#E0F2FE] text-[#0284C7] shrink-0">
                  <Gamepad2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#17211B] leading-snug">
                    Limited-Time Free to Play
                  </h2>
                  <p className="text-xs text-[#68736B] hidden sm:block">
                    Play these full games 100% free this weekend on Steam &amp; Epic Games Store
                  </p>
                </div>
              </div>
              <Link
                href="/free-games?tab=free-to-play"
                className="text-xs sm:text-sm font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>View Free Weekends</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {freeToPlayGames.map(game => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          </section>
        )}

        {/* 5. Best Deals Today */}
        {!searchQuery.trim() && !loading && bestDealsToday.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-500" />
                <h2 className="text-xl font-bold text-[#17211B]">
                  Best Deals Today
                </h2>
              </div>
              <Link
                href="/deals?sort=score"
                className="text-xs sm:text-sm font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
              >
                <span>View All Deals</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <GameGrid games={bestDealsToday} />
          </section>
        )}

        {/* 6. Biggest Discounts */}
        {!searchQuery.trim() && !loading && biggestDiscounts.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
              <div className="flex items-center gap-2">
                <Percent className="w-5 h-5 text-[#15803D]" />
                <h2 className="text-xl font-bold text-[#17211B]">
                  Biggest Discounts
                </h2>
              </div>
              <Link
                href="/deals?sort=discount"
                className="text-xs sm:text-sm font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <GameGrid games={biggestDiscounts} />
          </section>
        )}

        {/* 7. Ending Soon */}
        {!searchQuery.trim() && !loading && endingSoonGames.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5EAE5]">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#B91C1C]" />
                <h2 className="text-xl font-bold text-[#17211B]">
                  Ending Soon
                </h2>
              </div>
              <Link
                href="/deals?sort=ending-soon"
                className="text-xs sm:text-sm font-semibold text-[#15803D] hover:underline inline-flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <GameGrid games={endingSoonGames} />
          </section>
        )}

        {/* Informational SEO Guide: Free Steam Games & Verified Deals */}
        {!searchQuery.trim() && !loading && (
          <section className="bg-white rounded-2xl border border-[#E5EAE5] p-6 sm:p-8 space-y-4 shadow-2xs">
            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black text-[#17211B] tracking-tight">
                Claim Free Steam Games, Epic Freebies & Historical Low Deals
              </h2>
              <p className="text-sm sm:text-base text-[#68736B] leading-relaxed">
                Welcome to LootOps, your real-time tracker for limited-time free PC games and deep discounts.
                Digital storefronts like Steam, Epic Games Store, and GOG regularly launch 100% off promotional giveaways that let you keep full PC games forever in your personal game library.
                Our automated verification engine scans authorized official stores 24/7 to spotlight active free Steam games, weekly Epic giveaways, and verified price cuts.
                Zero unauthorized key resellers, zero malware risk-only direct, legitimate storefront links to elevate your gaming experience without spending a dime.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#F8FAF8] border border-[#E5EAE5]/60 space-y-1">
                <h3 className="font-bold text-sm text-[#17211B]">100% Free to Keep</h3>
                <p className="text-xs text-[#68736B]">Claim promotional free Steam game drops and Epic giveaways to permanently own them in your library.</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAF8] border border-[#E5EAE5]/60 space-y-1">
                <h3 className="font-bold text-sm text-[#17211B]">Verified Official Stores</h3>
                <p className="text-xs text-[#68736B]">Direct links to Steam, Epic Games Store, GOG, and authorized publishers. Zero grey-market key resellers.</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAF8] border border-[#E5EAE5]/60 space-y-1">
                <h3 className="font-bold text-sm text-[#17211B]">Instant Expiry Alerts</h3>
                <p className="text-xs text-[#68736B]">Ending soon countdowns ensure you claim limited-time PC game deals before they expire back to full price.</p>
              </div>
            </div>
          </section>
        )}

        {/* 8. Browser Extensions: Never Miss a Free Game */}
        {children || <BrowserExtensionsSection />}
      </main>

      <Footer />
    </div>
  );
}

