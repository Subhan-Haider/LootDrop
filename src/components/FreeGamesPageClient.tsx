'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import type { GamesDataResponse } from '@/types/game';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { GameGrid } from '@/components/GameGrid';
import { SearchBar } from '@/components/SearchBar';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { EmptyState } from '@/components/EmptyState';
import { ErrorMessage } from '@/components/ErrorMessage';
import { useGamesData } from '@/lib/hooks/useGamesData';
import { getCanonicalBaseTitle, isSameStoreOffer } from '@/lib/deduplicate';
import { Clock, Gift, Calendar, Search, KeyRound, Gamepad2 } from 'lucide-react';

type CategoryFilter = 'all' | 'free-to-keep' | 'free-to-play' | 'other' | 'ending-soon' | 'coming-soon';

export function FreeGamesPage({ initialData }: { initialData?: GamesDataResponse }) {
  const { data, loading, error, isRefreshing, refresh } = useGamesData(initialData);

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    setCurrentTime(Date.now());
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const store = params.get('store');
      if (store?.toLowerCase() === 'steam') setSelectedStore('Steam');
      if (store?.toLowerCase() === 'epic') setSelectedStore('Epic Games Store');
      const tab = params.get('tab');
      if (tab === 'free-to-play' || tab === 'free-to-keep' || tab === 'other' || tab === 'ending-soon' || tab === 'coming-soon') {
        setActiveCategory(tab as CategoryFilter);
      }
    }
  }, []);

  // Extract all relevant limited-time giveaways, upcoming promotions, and free-to-play staples (filtering expired giveaways)
  const allFreeItems = useMemo(() => {
    if (!data?.items) return [];
    return data.items.filter(i => {
      if (currentTime && i.isGiveaway && i.promotionEnd) {
        const end = new Date(i.promotionEnd).getTime();
        if (!isNaN(end) && currentTime >= end) return false;
      }
      return i.isGiveaway || i.isUpcoming || i.isFreeToPlay;
    });
  }, [data, currentTime]);

  // Tab counts
  const categoryCounts = useMemo(() => {
    const counts = {
      all: 0,
      'free-to-keep': 0,
      'free-to-play': 0,
      other: 0,
      'ending-soon': 0,
      'coming-soon': 0,
    };
    const items = selectedStore === 'all'
      ? allFreeItems
      : allFreeItems.filter(i => i.storeName.toLowerCase() === selectedStore.toLowerCase());

    for (const item of items) {
      if (item.isGiveaway) {
        counts.all++;
        if (item.storeName === 'Other') {
          counts.other++;
        } else {
          counts['free-to-keep']++;
        }
      }
      if (item.isFreeToPlay) {
        counts['free-to-play']++;
        counts.all++;
      }
      if (item.isUpcoming) {
        counts['coming-soon']++;
      }
      if (item.isEndingSoon && item.isGiveaway) {
        counts['ending-soon']++;
      }
    }
    return counts;
  }, [allFreeItems, selectedStore]);

  // Filtered list
  const filteredGames = useMemo(() => {
    const list = allFreeItems.filter(game => {
      // 1. Category filter
      if (activeCategory === 'all') {
        if (!game.isGiveaway && !game.isUpcoming && !game.isFreeToPlay) return false;
      } else if (activeCategory === 'free-to-keep') {
        if (!game.isGiveaway || game.storeName === 'Other') return false;
      } else if (activeCategory === 'free-to-play') {
        if (!game.isFreeToPlay) return false;
      } else if (activeCategory === 'other') {
        if (!game.isGiveaway || game.storeName !== 'Other') return false;
      } else if (activeCategory === 'coming-soon') {
        if (!game.isUpcoming) return false;
      } else if (activeCategory === 'ending-soon') {
        if (!game.isEndingSoon || !game.isGiveaway) return false;
      }

      // 2. Store filter
      if (selectedStore !== 'all' && game.storeName.toLowerCase() !== selectedStore.toLowerCase()) {
        return false;
      }

      // 3. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        if (!game.title.toLowerCase().includes(q) && !game.storeName.toLowerCase().includes(q)) {
          return false;
        }
      }

      return true;
    });

    const seenBases = new Set<string>();
    const unique: typeof list = [];
    for (const g of list) {
      const base = getCanonicalBaseTitle(g.title);
      if (seenBases.has(base)) continue;
      seenBases.add(base);
      unique.push(g);
    }
    return unique;
  }, [allFreeItems, activeCategory, selectedStore, searchQuery]);

  // Segmented lists for sectioned layout (with guaranteed base game deduplication across sections)
  const directFreeToKeepList = useMemo(() => {
    const list = filteredGames
      .filter(g => g.isGiveaway && g.storeName !== 'Other')
      .sort((a, b) => {
        const aDirect = (a.storeName === 'Epic Games Store' || a.storeName === 'Steam' || a.storeName === 'GOG') && !a.id.includes('-gp-') ? 2 : 1;
        const bDirect = (b.storeName === 'Epic Games Store' || b.storeName === 'Steam' || b.storeName === 'GOG') && !b.id.includes('-gp-') ? 2 : 1;
        if (aDirect !== bDirect) return bDirect - aDirect;

        const priceDiff = (b.originalPrice || 0) - (a.originalPrice || 0);
        if (Math.abs(priceDiff) > 0.01) return priceDiff;

        const startA = a.promotionStart ? new Date(a.promotionStart).getTime() : 0;
        const startB = b.promotionStart ? new Date(b.promotionStart).getTime() : 0;
        if (startA !== startB) return startB - startA;

        return (b.score ?? 0) - (a.score ?? 0);
      });

    const seenBases = new Set<string>();
    const unique: typeof list = [];
    for (const g of list) {
      const base = getCanonicalBaseTitle(g.title);
      if (seenBases.has(base)) continue;
      seenBases.add(base);
      unique.push(g);
    }
    return unique;
  }, [filteredGames]);

  const otherClaimsList = useMemo(() => {
    const directBases = new Set(directFreeToKeepList.map(g => getCanonicalBaseTitle(g.title)));
    const list = filteredGames.filter(g => g.isGiveaway && g.storeName === 'Other');

    const seenBases = new Set<string>();
    const unique: typeof list = [];
    for (const g of list) {
      const base = getCanonicalBaseTitle(g.title);
      // Skip if already represented in official direct store section or earlier in this section
      if (directBases.has(base) || seenBases.has(base)) continue;
      if (
        Array.from(directBases).some(
          db =>
            base.startsWith(db) ||
            db.startsWith(base) ||
            (base.length >= 10 && db.length >= 10 && (base.includes(db) || db.includes(base)))
        )
      ) {
        continue;
      }
      if (
        Array.from(seenBases).some(
          sb =>
            base.startsWith(sb) ||
            sb.startsWith(base) ||
            (base.length >= 10 && sb.length >= 10 && (base.includes(sb) || sb.includes(base)))
        )
      ) {
        continue;
      }
      if (
        directFreeToKeepList.some(
          d =>
            isSameStoreOffer(d, g) ||
            (g.imageUrl && d.imageUrl && g.imageUrl === d.imageUrl)
        )
      ) {
        continue;
      }
      if (
        unique.some(
          u =>
            isSameStoreOffer(u, g) ||
            (g.imageUrl && u.imageUrl && g.imageUrl === u.imageUrl)
        )
      ) {
        continue;
      }

      seenBases.add(base);
      unique.push(g);
    }
    return unique;
  }, [filteredGames, directFreeToKeepList]);

  const freeToPlayList = useMemo(() => {
    return filteredGames
      .filter(g => g.isFreeToPlay)
      .sort((a, b) => (b.steamRatingPercent ?? b.score ?? 0) - (a.steamRatingPercent ?? a.score ?? 0));
  }, [filteredGames]);

  const endingSoonList = useMemo(() => {
    return filteredGames.filter(g => g.isGiveaway && g.isEndingSoon);
  }, [filteredGames]);

  const upcomingList = useMemo(() => {
    return allFreeItems.filter(g => {
      if (!g.isUpcoming) return false;
      if (selectedStore !== 'all' && g.storeName.toLowerCase() !== selectedStore.toLowerCase()) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        if (!g.title.toLowerCase().includes(q) && !g.storeName.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allFreeItems, selectedStore, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF8]" suppressHydrationWarning>
      <Header
        lastUpdated={data?.lastUpdated}
        onRefresh={refresh}
        isRefreshing={isRefreshing}
      />

      {/* Page Header */}
      <section className="bg-white border-b border-[#E5EAE5] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#17211B]">
                Free PC Games
              </h1>
              <p className="text-xs sm:text-sm text-[#68736B] mt-0.5 max-w-xl">
                Claim 100% off limited-time free-to-keep games from Epic Games Store and Steam, and track upcoming giveaways before they expire.
              </p>
              <div className="mt-2 text-[11px] text-[#68736B] flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#15803D]" />
                <span suppressHydrationWarning>
                  Last checked: <strong>{data?.lastUpdated ? new Date(data.lastUpdated).toLocaleTimeString() : 'Just now'}</strong>
                </span>
              </div>
            </div>

            <div className="w-full md:w-72">
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search free giveaways..."
              />
            </div>
          </div>

          {/* Filter Controls */}
          <div className="pt-3 border-t border-[#E5EAE5] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            {/* Category Tabs (Horizontally scrollable on mobile, flex-wrap on desktop) */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 md:pb-0 md:flex-wrap -mx-4 px-4 md:mx-0 md:px-0">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-95 focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'all'
                    ? 'bg-[#15803D] text-white shadow-2xs'
                    : 'bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] hover:bg-[#E5EAE5]'
                  }`}
              >
                All Giveaways ({categoryCounts.all})
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('free-to-keep')}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-95 focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'free-to-keep'
                    ? 'bg-[#15803D] text-white shadow-2xs'
                    : 'bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] hover:bg-[#E5EAE5]'
                  }`}
              >
                Official Stores (Steam &amp; Epic) ({categoryCounts['free-to-keep']})
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('free-to-play')}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 text-xs flex items-center gap-1.5 justify-center active:scale-95 focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'free-to-play'
                    ? 'bg-[#15803D] text-white shadow-2xs'
                    : 'bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] hover:bg-[#E5EAE5]'
                  }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Free Weekend ({categoryCounts['free-to-play']})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('other')}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-95 focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'other'
                    ? 'bg-[#15803D] text-white shadow-2xs'
                    : 'bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] hover:bg-[#E5EAE5]'
                  }`}
              >
                Third-Party Websites ({categoryCounts.other})
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('ending-soon')}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-95 focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'ending-soon'
                    ? 'bg-[#15803D] text-white shadow-2xs'
                    : 'bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] hover:bg-[#E5EAE5]'
                  }`}
              >
                Ending Soon ({categoryCounts['ending-soon']})
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('coming-soon')}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg font-semibold transition-colors whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-95 focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'coming-soon'
                    ? 'bg-[#15803D] text-white shadow-2xs'
                    : 'bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] hover:bg-[#E5EAE5]'
                  }`}
              >
                Coming Soon ({categoryCounts['coming-soon']})
              </button>
            </div>

            {/* Store Filter */}
            <div className="flex items-center gap-2 shrink-0 pt-1 md:pt-0 w-full md:w-auto">
              <label htmlFor="store-select" className="text-[#68736B] font-semibold text-xs whitespace-nowrap shrink-0">Store:</label>
              <select
                id="store-select"
                value={selectedStore}
                onChange={e => setSelectedStore(e.target.value)}
                className="w-full md:w-auto min-h-[44px] sm:min-h-[38px] bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] font-medium rounded-lg px-3 py-2 sm:py-1.5 focus:outline-none focus:border-[#22C55E] text-xs"
              >
                <option value="all">All Stores</option>
                <option value="Epic Games Store">Epic Games Store (Official)</option>
                <option value="Steam">Steam (Official)</option>
                <option value="Other">Third-Party Websites (Other)</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <nav className="mb-6 flex flex-wrap gap-4 text-sm underline" aria-label="Game guides">
          <Link href="/best-free-pc-games">Best free PC games</Link>
          <Link href="/free-steam-games">Free Steam games</Link>
        </nav>
        <section className="mb-6 space-y-2 text-sm text-[#68736B]">
          <h2 className="font-bold text-[#17211B]">How to claim Epic Games giveaways</h2>
          <p>Open the official Epic Games Store offer, sign in, and check the price and regional availability. Complete the zero-price checkout before the displayed deadline and confirm the game appears in your library. Packs and add-ons may require a base game.</p>
        </section>
        {loading && <LoadingSkeleton count={8} />}

        {error && !loading && (
          <ErrorMessage message={error} onRetry={() => refresh()} />
        )}

        {!loading && filteredGames.length === 0 && (
          <EmptyState
            title="No free giveaways found"
            description="There are no active giveaways matching your current filter or store selection."
            actionText="Reset Filters"
            onAction={() => {
              setActiveCategory('all');
              setSelectedStore('all');
              setSearchQuery('');
            }}
          />
        )}

        {/* 1. If searching, show single search results section */}
        {!loading && searchQuery.trim() && filteredGames.length > 0 && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#E5EAE5]">
              <div className="flex flex-wrap items-center gap-2">
                <Search className="w-5 h-5 text-[#15803D] shrink-0" />
                <h2 className="text-lg sm:text-xl font-black text-[#17211B] tracking-tight">
                  Search Results for &ldquo;{searchQuery}&rdquo;
                </h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#15803D] border border-[#B9F5CD] whitespace-nowrap shrink-0">
                  {filteredGames.length} found
                </span>
              </div>
            </div>
            <GameGrid games={filteredGames} />
          </div>
        )}

        {/* 2. Multi-section view when 'all' is selected without active search */}
        {!loading && !searchQuery.trim() && activeCategory === 'all' && filteredGames.length > 0 && (
          <div className="space-y-12">
            {/* Section A: Official Store Free Games */}
            {directFreeToKeepList.length > 0 && (
              <section className="space-y-4">
                <div className="pb-3 border-b border-[#E5EAE5]">
                  <div className="flex items-start gap-3">
                    <div className="p-2 sm:p-2.5 rounded-xl bg-[#DCFCE7] text-[#15803D] shadow-2xs shrink-0 mt-0.5">
                      <Gift className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-2xl font-black text-[#17211B] tracking-tight leading-snug">
                          Official Store Free Games (Steam &amp; Epic)
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#15803D] border border-[#B9F5CD] whitespace-nowrap shrink-0">
                          {directFreeToKeepList.length} Active
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
                        Claim 100% free games directly on the official Steam and Epic Games Store websites - no third-party keys or extra signups required.
                      </p>
                    </div>
                  </div>
                </div>
                <GameGrid games={directFreeToKeepList} />
              </section>
            )}

            {/* Section B: Third-Party Website Giveaways */}
            {otherClaimsList.length > 0 && (
              <section className="space-y-4">
                <div className="pb-3 border-b border-[#E5EAE5]">
                  <div className="flex items-start gap-3">
                    <div className="p-2 sm:p-2.5 rounded-xl bg-[#F3E8FF] text-[#7E22CE] shadow-2xs shrink-0 mt-0.5">
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-2xl font-black text-[#17211B] tracking-tight leading-snug">
                          Third-Party Website Giveaways &amp; Keys
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F3E8FF] text-[#7E22CE] border border-[#E9D5FF] whitespace-nowrap shrink-0">
                          {otherClaimsList.length} Available
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
                        Free game keys, DLC packs, and in-game loot claimed through third-party platforms (Alienware Arena, LootOps, partner sites).
                      </p>
                    </div>
                  </div>
                </div>
                <GameGrid games={otherClaimsList} />
              </section>
            )}

            {/* Section C: Popular Free-to-Play Games */}
            {freeToPlayList.length > 0 && (
              <section className="space-y-4">
                <div className="pb-3 border-b border-[#E5EAE5]">
                  <div className="flex items-start gap-3">
                    <div className="p-2 sm:p-2.5 rounded-xl bg-[#E0F2FE] text-[#0284C7] shadow-2xs shrink-0 mt-0.5">
                      <Gamepad2 className="w-5 h-5 text-[#0284C7]" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-2xl font-black text-[#17211B] tracking-tight leading-snug">
                          Limited-Time Free to Play (Free Weekends)
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] whitespace-nowrap shrink-0">
                          {freeToPlayList.length} Available
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
                        Full games temporarily free to download and play during limited-time promotions (Free Weekends on Steam).
                      </p>
                    </div>
                  </div>
                </div>
                <GameGrid games={freeToPlayList} />
              </section>
            )}

            {/* Section D: Giveaways Ending Soon */}
            {endingSoonList.length > 0 && (
              <section className="space-y-4">
                <div className="pb-3 border-b border-[#E5EAE5]">
                  <div className="flex items-start gap-3">
                    <div className="p-2 sm:p-2.5 rounded-xl bg-[#FEE2E2] text-[#B91C1C] shadow-2xs shrink-0 mt-0.5">
                      <Clock className="w-5 h-5 text-[#B91C1C]" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-2xl font-black text-[#17211B] tracking-tight leading-snug">
                          Ending Soon
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] whitespace-nowrap shrink-0">
                          {endingSoonList.length} Ending Soon
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
                        Expiring within 48 hours &mdash; claim them now before the offer disappears.
                      </p>
                    </div>
                  </div>
                </div>
                <GameGrid games={endingSoonList} />
              </section>
            )}

            {/* Section D: Upcoming Giveaways */}
            {upcomingList.length > 0 && (
              <section className="space-y-4">
                <div className="pb-3 border-b border-[#E5EAE5]">
                  <div className="flex items-start gap-3">
                    <div className="p-2 sm:p-2.5 rounded-xl bg-[#FEF3C7] text-[#B45309] shadow-2xs shrink-0 mt-0.5">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-2xl font-black text-[#17211B] tracking-tight leading-snug">
                          Upcoming Giveaways
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] whitespace-nowrap shrink-0">
                          {upcomingList.length} Coming Soon
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
                        Mark your calendar - verified upcoming promotions with live countdown timers.
                      </p>
                    </div>
                  </div>
                </div>
                <GameGrid games={upcomingList} />
              </section>
            )}
          </div>
        )}

        {/* 3. Single Category View (when user explicitly clicked a category tab) */}
        {!loading && !searchQuery.trim() && activeCategory !== 'all' && filteredGames.length > 0 && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#E5EAE5]">
              <div className="flex items-start gap-3">
                <div className={`p-2 sm:p-2.5 rounded-xl shrink-0 mt-0.5 ${
                  activeCategory === 'free-to-play'
                    ? 'bg-[#E0F2FE] text-[#0284C7]'
                    : activeCategory === 'other'
                    ? 'bg-[#F3E8FF] text-[#7E22CE]'
                    : activeCategory === 'coming-soon'
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : activeCategory === 'ending-soon'
                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                    : 'bg-[#DCFCE7] text-[#15803D]'
                }`}>
                  {activeCategory === 'free-to-keep' && <Gift className="w-5 h-5" />}
                  {activeCategory === 'free-to-play' && <Gamepad2 className="w-5 h-5 text-[#0284C7]" />}
                  {activeCategory === 'other' && <KeyRound className="w-5 h-5 text-[#7E22CE]" />}
                  {activeCategory === 'coming-soon' && <Calendar className="w-5 h-5 text-[#B45309]" />}
                  {activeCategory === 'ending-soon' && <Clock className="w-5 h-5 text-[#B91C1C]" />}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg sm:text-2xl font-black text-[#17211B] tracking-tight leading-snug">
                      {activeCategory === 'free-to-keep' && 'Official Store Free Games (Steam & Epic)'}
                      {activeCategory === 'free-to-play' && 'Limited-Time Free to Play (Free Weekends)'}
                      {activeCategory === 'other' && 'Third-Party Website Giveaways & Keys'}
                      {activeCategory === 'coming-soon' && 'Upcoming Giveaways'}
                      {activeCategory === 'ending-soon' && 'Giveaways Ending Soon'}
                    </h2>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#15803D] border border-[#B9F5CD] whitespace-nowrap shrink-0">
                      {filteredGames.length} Available
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
                    {activeCategory === 'free-to-keep' && 'Claim 100% free games directly on official store websites (Steam & Epic Games Store).'}
                    {activeCategory === 'free-to-play' && 'Full paid games temporarily available to download and play for free during promotional free weekends.'}
                    {activeCategory === 'other' && 'Free game keys, DLC packs, and in-game loot claimed through third-party platforms and promotional sites.'}
                    {activeCategory === 'coming-soon' && 'Confirmed future giveaways scheduled to start soon.'}
                    {activeCategory === 'ending-soon' && 'Offers expiring in less than 48 hours - claim them before they disappear!'}
                  </p>
                </div>
              </div>
            </div>
            <GameGrid games={filteredGames} />
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
