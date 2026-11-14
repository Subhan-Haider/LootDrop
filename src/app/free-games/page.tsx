'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { GameGrid } from '@/components/GameGrid';
import { SearchBar } from '@/components/SearchBar';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { EmptyState } from '@/components/EmptyState';
import { ErrorMessage } from '@/components/ErrorMessage';
import { useGamesData } from '@/lib/hooks/useGamesData';
import { getCanonicalBaseTitle, isSameStoreOffer } from '@/lib/deduplicate';
import { Clock, Gift, Calendar, Search, KeyRound, Gamepad2, Sparkles, BadgeCheck } from 'lucide-react';

type CategoryFilter = 'all' | 'free-to-keep' | 'free-to-play' | 'other' | 'ending-soon' | 'coming-soon';

export default function FreeGamesPage() {
  const { data, loading, error, isRefreshing, refresh } = useGamesData();

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    setCurrentTime(Date.now());
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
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
    <div className="min-h-screen flex flex-col bg-[#F6F8F5]" suppressHydrationWarning>
      <Header
        lastUpdated={data?.lastUpdated}
        onRefresh={refresh}
        isRefreshing={isRefreshing}
      />

      {/* Page Header */}
      <section className="relative isolate overflow-hidden border-b border-[#E4EAE3] bg-[radial-gradient(ellipse_at_50%_-30%,#e5f5e9_0%,#ffffff_55%,#f6f8f5_100%)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-44 h-96 w-96 rounded-full border border-[#d9ebdd] bg-white/30" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-28 h-64 w-64 rounded-full border border-[#d9ebdd]/80" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-5 sm:pt-14 sm:pb-7 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-7">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D5EFDE] bg-white/80 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#287347] shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                The free game drop
              </div>
              <h1 className="mt-4 text-4xl sm:text-5xl md:text-[3.5rem] font-black leading-[1.03] tracking-[-0.045em] text-[#17211B]">
                Great games.<br className="hidden sm:block" /> <span className="text-[#15803D]">Absolutely free.</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#68736B]">
                Find verified games to keep, limited-time free weekends, and upcoming giveaways from stores you trust.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#526056]">
                <span className="inline-flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-[#15803D]" />Verified offers</span>
                <span className="inline-flex items-center gap-2"><Gift className="h-4 w-4 text-[#15803D]" />Free to keep picks</span>
                <span className="inline-flex items-center gap-2"><Clock className="h-4 w-4 text-[#15803D]" />Expiry tracked</span>
              </div>
            </div>

            <div className="w-full lg:w-[350px] shrink-0 rounded-2xl border border-[#E4EAE3] bg-white/85 p-3 shadow-[0_10px_30px_rgba(23,33,27,0.06)] backdrop-blur-sm">
              <div className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#68736B]">Find your next game</div>
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search games or stores..."
                className="[&_input]:rounded-xl [&_input]:border-[#E4EAE3] [&_input]:shadow-none [&_input]:focus:ring-2 [&_input]:focus:ring-[#D5EFDE]"
              />
              <p className="mt-2 px-1 text-[11px] text-[#89938B]" suppressHydrationWarning>
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#22A354] align-middle" />
                Updated {data?.lastUpdated ? new Date(data.lastUpdated).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'just now'}
              </p>
            </div>
          </div>

          {/* Filter Controls */}
          <div className="rounded-2xl border border-[#E4EAE3] bg-white/90 p-3 sm:p-4 shadow-[0_12px_32px_rgba(23,33,27,0.06)] backdrop-blur-sm text-xs">
            <div className="mb-3 flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-[0.12em] text-[#68736B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22A354]" />Browse by type
            </div>
            {/* Category Tabs (Horizontally scrollable on mobile, flex-wrap on desktop) */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 md:flex-wrap md:overflow-visible -mx-3 px-3 sm:-mx-4 sm:px-4 md:mx-0 md:px-0">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'all'
                    ? 'bg-[#176B39] text-white shadow-[0_4px_12px_rgba(21,128,61,0.20)]'
                    : 'bg-[#F7F9F7] border border-[#E4EAE3] text-[#526056] hover:bg-[#EFF5F0] hover:border-[#C9DFCE]'
                  }`}
              >
                All Giveaways ({categoryCounts.all})
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('free-to-keep')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'free-to-keep'
                    ? 'bg-[#176B39] text-white shadow-[0_4px_12px_rgba(21,128,61,0.20)]'
                    : 'bg-[#F7F9F7] border border-[#E4EAE3] text-[#526056] hover:bg-[#EFF5F0] hover:border-[#C9DFCE]'
                  }`}
              >
                Official Stores (Steam &amp; Epic) ({categoryCounts['free-to-keep']})
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('free-to-play')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap shrink-0 text-xs flex items-center gap-1.5 justify-center active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'free-to-play'
                    ? 'bg-[#176B39] text-white shadow-[0_4px_12px_rgba(21,128,61,0.20)]'
                    : 'bg-[#F7F9F7] border border-[#E4EAE3] text-[#526056] hover:bg-[#EFF5F0] hover:border-[#C9DFCE]'
                  }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Free Weekend ({categoryCounts['free-to-play']})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('other')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'other'
                    ? 'bg-[#176B39] text-white shadow-[0_4px_12px_rgba(21,128,61,0.20)]'
                    : 'bg-[#F7F9F7] border border-[#E4EAE3] text-[#526056] hover:bg-[#EFF5F0] hover:border-[#C9DFCE]'
                  }`}
              >
                Third-Party Websites ({categoryCounts.other})
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('ending-soon')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'ending-soon'
                    ? 'bg-[#176B39] text-white shadow-[0_4px_12px_rgba(21,128,61,0.20)]'
                    : 'bg-[#F7F9F7] border border-[#E4EAE3] text-[#526056] hover:bg-[#EFF5F0] hover:border-[#C9DFCE]'
                  }`}
              >
                Ending Soon ({categoryCounts['ending-soon']})
              </button>

              <button
                type="button"
                onClick={() => setActiveCategory('coming-soon')}
                className={`min-h-[44px] px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap shrink-0 text-xs flex items-center justify-center active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#22C55E] ${activeCategory === 'coming-soon'
                    ? 'bg-[#176B39] text-white shadow-[0_4px_12px_rgba(21,128,61,0.20)]'
                    : 'bg-[#F7F9F7] border border-[#E4EAE3] text-[#526056] hover:bg-[#EFF5F0] hover:border-[#C9DFCE]'
                  }`}
              >
                Coming Soon ({categoryCounts['coming-soon']})
              </button>
            </div>

            {/* Store Filter */}
            <div className="mt-3 flex items-center gap-2 border-t border-[#EDF0EC] pt-3 md:ml-auto md:w-auto">
              <label htmlFor="store-select" className="text-[#68736B] font-semibold text-xs whitespace-nowrap shrink-0">Store</label>
              <select
                id="store-select"
                value={selectedStore}
                onChange={e => setSelectedStore(e.target.value)}
                className="w-full md:w-auto min-h-[42px] bg-[#F7F9F7] border border-[#E4EAE3] text-[#17211B] font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-[#22C55E] text-xs"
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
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
              <section className="space-y-5 rounded-3xl border border-[#E4EAE3] bg-white/75 p-4 shadow-[0_8px_24px_rgba(23,33,27,0.035)] sm:p-6">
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
              <section className="space-y-5 rounded-3xl border border-[#E4EAE3] bg-white/75 p-4 shadow-[0_8px_24px_rgba(23,33,27,0.035)] sm:p-6">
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
              <section className="space-y-5 rounded-3xl border border-[#E4EAE3] bg-white/75 p-4 shadow-[0_8px_24px_rgba(23,33,27,0.035)] sm:p-6">
                <div className="pb-3 border-b border-[#E5EAE5]">
                  <div className="flex items-start gap-3">
                    <div className="p-2 sm:p-2.5 rounded-xl bg-[#E0F2FE] text-[#0284C7] shadow-2xs shrink-0 mt-0.5">
                      <Gamepad2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-2xl font-black text-[#17211B] tracking-tight leading-snug">
                          Limited-Time Free to Play (Free Weekends)
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] whitespace-nowrap shrink-0">
                          {freeToPlayList.length} Active
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
                        Play these full games 100% free for a limited time before the weekend trial expires.
                      </p>
                    </div>
                  </div>
                </div>
                <GameGrid games={freeToPlayList} />
              </section>
            )}

            {/* Section D: Giveaways Ending Soon */}
            {endingSoonList.length > 0 && (
              <section className="space-y-5 rounded-3xl border border-[#E4EAE3] bg-white/75 p-4 shadow-[0_8px_24px_rgba(23,33,27,0.035)] sm:p-6">
                <div className="pb-3 border-b border-[#E5EAE5]">
                  <div className="flex items-start gap-3">
                    <div className="p-2 sm:p-2.5 rounded-xl bg-[#FEE2E2] text-[#B91C1C] shadow-2xs shrink-0 mt-0.5">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg sm:text-2xl font-black text-[#17211B] tracking-tight leading-snug">
                          Ending Soon
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] whitespace-nowrap shrink-0">
                          {endingSoonList.length} Expiring
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
                        These limited-time promotions end soon - grab them before they return to regular price!
                      </p>
                    </div>
                  </div>
                </div>
                <GameGrid games={endingSoonList} />
              </section>
            )}

            {/* Section D: Upcoming Giveaways */}
            {upcomingList.length > 0 && (
              <section className="space-y-5 rounded-3xl border border-[#E4EAE3] bg-white/75 p-4 shadow-[0_8px_24px_rgba(23,33,27,0.035)] sm:p-6">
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
