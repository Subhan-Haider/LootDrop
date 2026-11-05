'use client';

import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { GameGrid } from '@/components/GameGrid';
import { SearchBar } from '@/components/SearchBar';
import { DealsFilterPanel } from '@/components/FilterPanel';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { EmptyState } from '@/components/EmptyState';
import { ErrorMessage } from '@/components/ErrorMessage';
import { useGamesData } from '@/lib/hooks/useGamesData';
import { useCurrency } from '@/lib/context/CurrencyContext';
import { GamesDataResponse } from '@/types/game';
import { ChevronDown } from 'lucide-react';

const PAGE_SIZE = 8;

interface DealsPageClientProps {
  initialData?: GamesDataResponse;
}

export function DealsPageClient({ initialData }: DealsPageClientProps) {
  const searchParams = useSearchParams();
  const initialSort = searchParams.get('sort') || 'best-deal';
  const initialQuery = searchParams.get('q') || '';

  const { currency } = useCurrency();
  const { data, loading, error, isRefreshing, refresh } = useGamesData(initialData);

  // Filter state
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedStore, setSelectedStore] = useState('all');
  const [minDiscount, setMinDiscount] = useState('all');
  const [maxPrice, setMaxPrice] = useState('all');
  const [sortBy, setSortBy] = useState(initialSort);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // All paid deals on sale
  const allDeals = useMemo(() => {
    if (!data?.items) return [];
    return data.items.filter(
      item => item.gameType === 'on-sale' || item.gameType === 'deal' || (!item.isGiveaway && !item.isFreeToPlay && !item.isUpcoming)
    );
  }, [data]);

  // Available stores
  const availableStores = useMemo(() => {
    const set = new Set<string>();
    for (const d of allDeals) {
      set.add(d.storeName);
    }
    return Array.from(set).sort();
  }, [allDeals]);

  // Filter and sort
  const filteredDeals = useMemo(() => {
    const result = allDeals.filter(deal => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        if (!deal.title.toLowerCase().includes(q) && !deal.storeName.toLowerCase().includes(q)) {
          return false;
        }
      }

      // Store
      if (selectedStore !== 'all' && deal.storeName !== selectedStore) {
        return false;
      }

      // Min Discount
      if (minDiscount !== 'all') {
        const min = parseInt(minDiscount, 10);
        if ((deal.discountPercent ?? 0) < min) return false;
      }

      // Max Price
      if (maxPrice !== 'all') {
        const max = parseFloat(maxPrice);
        const effectivePrice =
          currency === 'CAD'
            ? Math.round((deal.currentPrice ?? Infinity) * 1.36 * 100) / 100
            : (deal.currentPrice ?? Infinity);
        if (effectivePrice > max) return false;
      }

      return true;
    });

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'discount') {
        return (b.discountPercent ?? 0) - (a.discountPercent ?? 0);
      }
      if (sortBy === 'price-low') {
        return (a.currentPrice ?? Infinity) - (b.currentPrice ?? Infinity);
      }
      if (sortBy === 'ending-soon') {
        const timeA = a.promotionEnd ? new Date(a.promotionEnd).getTime() : Infinity;
        const timeB = b.promotionEnd ? new Date(b.promotionEnd).getTime() : Infinity;
        return timeA - timeB;
      }
      // 'best-deal' (score)
      return b.score - a.score;
    });

    return result;
  }, [allDeals, searchQuery, selectedStore, minDiscount, maxPrice, sortBy, currency]);

  const pagedDeals = useMemo(() => {
    return filteredDeals.slice(0, visibleCount);
  }, [filteredDeals, visibleCount]);

  const hasMore = visibleCount < filteredDeals.length;

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedStore('all');
    setMinDiscount('all');
    setMaxPrice('all');
    setSortBy('best-deal');
    setVisibleCount(PAGE_SIZE);
  };

  const isFiltered =
    searchQuery !== '' ||
    selectedStore !== 'all' ||
    minDiscount !== 'all' ||
    maxPrice !== 'all' ||
    sortBy !== 'best-deal';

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
                All PC Deals
              </h1>
              <p className="text-xs sm:text-sm text-[#68736B] mt-0.5 max-w-xl">
                Compare discounted PC games across authorized stores with verified historical lowest pricing.
              </p>
            </div>

            <div className="w-full md:w-72">
              <SearchBar
                value={searchQuery}
                onChange={val => {
                  setSearchQuery(val);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Search deals..."
              />
            </div>
          </div>

          {/* Filter Panel */}
          <DealsFilterPanel
            selectedStore={selectedStore}
            onStoreChange={val => {
              setSelectedStore(val);
              setVisibleCount(PAGE_SIZE);
            }}
            availableStores={availableStores}
            minDiscount={minDiscount}
            onMinDiscountChange={val => {
              setMinDiscount(val);
              setVisibleCount(PAGE_SIZE);
            }}
            maxPrice={maxPrice}
            onMaxPriceChange={val => {
              setMaxPrice(val);
              setVisibleCount(PAGE_SIZE);
            }}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onReset={resetFilters}
            isFiltered={isFiltered}
          />

          <div className="flex items-center justify-between text-xs text-[#68736B] pt-1">
            <span>
              Showing <strong>{pagedDeals.length}</strong> of <strong>{filteredDeals.length}</strong> deals
            </span>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {loading && <LoadingSkeleton count={8} />}

        {error && !loading && (
          <ErrorMessage message={error} onRetry={() => refresh()} />
        )}

        {!loading && filteredDeals.length === 0 && (
          <EmptyState
            title="No deals found"
            description="Try relaxing your price or discount filters."
            actionText="Reset Filters"
            onAction={resetFilters}
          />
        )}

        {!loading && pagedDeals.length > 0 && (
          <>
            <GameGrid games={pagedDeals} />

            {/* Pagination / View More Deals Button */}
            {hasMore ? (
              <div className="text-center pt-4">
                <button
                  id="view-more-deals-btn"
                  type="button"
                  onClick={() => setVisibleCount(prev => prev + PAGE_SIZE)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-6 py-3 rounded-lg font-bold text-sm bg-white border border-[#E5EAE5] text-[#17211B] hover:bg-[#F8FAF8] hover:border-[#15803D] hover:text-[#15803D] active:scale-[0.98] transition-all shadow-2xs focus-visible:outline-2 focus-visible:outline-[#15803D]"
                  aria-label="View more deals"
                >
                  <span>View More Deals ({filteredDeals.length - visibleCount} remaining)</span>
                  <ChevronDown className="w-4 h-4 text-[#15803D]" />
                </button>
              </div>
            ) : filteredDeals.length > PAGE_SIZE ? (
              <div className="text-center pt-4 text-xs font-semibold text-[#68736B]">
                All {filteredDeals.length} deals loaded
              </div>
            ) : null}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default DealsPageClient;
