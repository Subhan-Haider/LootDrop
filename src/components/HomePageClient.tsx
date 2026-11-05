'use client';

import React, { useState, useMemo } from 'react';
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
import { GamesDataResponse } from '@/types/game';
import {
  Gift,
  Flame,
  Percent,
  Clock,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';

interface HomePageClientProps {
  initialData?: GamesDataResponse;
  children?: React.ReactNode;
}

export default function HomePageClient({ initialData, children }: HomePageClientProps) {
  const { data, loading, error, isRefreshing, refresh } = useGamesData(initialData);
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Featured Free Game (first active official store giveaway, or fallback)
  const featuredFreeGame = useMemo(() => {
    if (!data?.items) return null;
    return (
      data.items.find(i => i.isGiveaway && i.storeName !== 'Other') ||
      data.items.find(i => i.isGiveaway) ||
      null
    );
  }, [data]);

  // 2. Free Games Right Now (prioritizing official store games first, then third-party)
  const freeGamesRightNow = useMemo(() => {
    if (!data?.items) return [];
    const giveaways = data.items.filter(i => i.isGiveaway && i.id !== featuredFreeGame?.id);
    return giveaways
      .sort((a, b) => {
        const aIsDirect = a.storeName !== 'Other' ? 1 : 0;
        const bIsDirect = b.storeName !== 'Other' ? 1 : 0;
        if (aIsDirect !== bIsDirect) return bIsDirect - aIsDirect;
        return (b.score ?? 0) - (a.score ?? 0);
      })
      .slice(0, 4);
  }, [data, featuredFreeGame]);

  // 3. Best Deals Today (highest score / best value)
  const bestDealsToday = useMemo(() => {
    if (!data?.items) return [];
    return data.items
      .filter(i => i.gameType === 'on-sale')
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [data]);

  // 4. Biggest Discounts (sorted by discount % descending)
  const biggestDiscounts = useMemo(() => {
    if (!data?.items) return [];
    return data.items
      .filter(i => i.gameType === 'on-sale' && (i.discountPercent ?? 0) > 0)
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
      <section className="bg-white border-b border-[#E5EAE5] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="max-w-3xl mx-auto space-y-4">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#17211B] tracking-tight">
              Your Next Game Might Be Free.
            </h1>
            <p className="text-sm sm:text-base text-[#68736B] max-w-xl mx-auto">
              Discover free games, limited-time giveaways, and incredible PC deals across Epic Games Store, Steam, and verified platforms.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/free-games"
              className="inline-flex items-center justify-center px-6 py-3 min-h-[44px] rounded-lg font-bold text-sm bg-[#15803D] hover:bg-[#166534] active:scale-[0.98] text-white shadow-xs transition-all focus-visible:outline-2 focus-visible:outline-[#15803D]"
            >
              <span>Explore Free Games</span>
            </Link>
            <Link
              href="/deals"
              className="inline-flex items-center justify-center px-6 py-3 min-h-[44px] rounded-lg font-bold text-sm bg-white hover:bg-[#F8FAF8] active:scale-[0.98] text-[#17211B] border border-[#E5EAE5] shadow-2xs transition-all focus-visible:outline-2 focus-visible:outline-[#15803D]"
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

        {/* 8. Browser Extensions: Never Miss a Free Game */}
        {children || <BrowserExtensionsSection />}
      </main>

      <Footer />
    </div>
  );
}

