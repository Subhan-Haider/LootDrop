'use client';

import React from 'react';
import { Filter, RotateCcw, ArrowUpDown } from 'lucide-react';
import { useCurrency } from '@/lib/context/CurrencyContext';

interface DealsFilterPanelProps {
  selectedStore: string;
  onStoreChange: (store: string) => void;
  availableStores: string[];
  minDiscount: string;
  onMinDiscountChange: (discount: string) => void;
  maxPrice: string;
  onMaxPriceChange: (price: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  onReset: () => void;
  isFiltered: boolean;
}

export function DealsFilterPanel({
  selectedStore,
  onStoreChange,
  availableStores,
  minDiscount,
  onMinDiscountChange,
  maxPrice,
  onMaxPriceChange,
  sortBy,
  onSortChange,
  onReset,
  isFiltered,
}: DealsFilterPanelProps) {
  const { currency: activeCurrency } = useCurrency();
  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-white border border-[#E5EAE5] space-y-3 shadow-xs">
      <div className="grid grid-cols-2 md:flex md:flex-wrap items-center gap-2.5 sm:gap-3 text-xs">
        {/* Store Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 col-span-1 min-w-0">
          <label htmlFor="deals-store-select" className="text-[#68736B] font-semibold text-[11px] sm:text-xs shrink-0">
            Store:
          </label>
          <select
            id="deals-store-select"
            value={selectedStore}
            onChange={e => onStoreChange(e.target.value)}
            className="w-full sm:w-auto min-w-0 min-h-[44px] sm:min-h-[38px] bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] rounded-lg px-2.5 py-2 sm:py-1.5 focus:outline-none focus:border-[#22C55E] text-xs font-medium"
          >
            <option value="all">All Stores</option>
            {availableStores.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Min Discount */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 col-span-1 min-w-0">
          <label htmlFor="deals-discount-select" className="text-[#68736B] font-semibold text-[11px] sm:text-xs shrink-0">
            Min Discount:
          </label>
          <select
            id="deals-discount-select"
            value={minDiscount}
            onChange={e => onMinDiscountChange(e.target.value)}
            className="w-full sm:w-auto min-w-0 min-h-[44px] sm:min-h-[38px] bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] rounded-lg px-2.5 py-2 sm:py-1.5 focus:outline-none focus:border-[#22C55E] text-xs font-medium"
          >
            <option value="all">Any Discount</option>
            <option value="50">50%+ Off</option>
            <option value="70">70%+ Off</option>
            <option value="80">80%+ Off</option>
            <option value="90">90%+ Off</option>
          </select>
        </div>

        {/* Max Price */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 col-span-1 min-w-0">
          <label htmlFor="deals-price-select" className="text-[#68736B] font-semibold text-[11px] sm:text-xs shrink-0">
            Max Price:
          </label>
          <select
            id="deals-price-select"
            value={maxPrice}
            onChange={e => onMaxPriceChange(e.target.value)}
            className="w-full sm:w-auto min-w-0 min-h-[44px] sm:min-h-[38px] bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] rounded-lg px-2.5 py-2 sm:py-1.5 focus:outline-none focus:border-[#22C55E] text-xs font-medium"
          >
            <option value="all">Any Price</option>
            <option value="5">Under {activeCurrency === 'CAD' ? 'CA$5' : '$5'}</option>
            <option value="10">Under {activeCurrency === 'CAD' ? 'CA$10' : '$10'}</option>
            <option value="15">Under {activeCurrency === 'CAD' ? 'CA$15' : '$15'}</option>
            <option value="20">Under {activeCurrency === 'CAD' ? 'CA$20' : '$20'}</option>
          </select>
        </div>

        {/* Sort By */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 col-span-1 min-w-0 md:ml-auto">
          <label htmlFor="deals-sort-select" className="text-[#68736B] font-semibold text-[11px] sm:text-xs flex items-center gap-1 shrink-0">
            <ArrowUpDown className="w-3 h-3 text-[#68736B]" />
            <span>Sort:</span>
          </label>
          <select
            id="deals-sort-select"
            value={sortBy}
            onChange={e => onSortChange(e.target.value)}
            className="w-full sm:w-auto min-w-0 min-h-[44px] sm:min-h-[38px] bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] font-bold rounded-lg px-2.5 py-2 sm:py-1.5 focus:outline-none focus:border-[#22C55E] text-xs"
          >
            <option value="best-deal">Best Value</option>
            <option value="discount">Biggest Discount</option>
            <option value="price-low">Lowest Price</option>
            <option value="ending-soon">Ending Soon</option>
          </select>
        </div>

        {/* Reset button */}
        {isFiltered && (
          <div className="col-span-2 md:col-span-1 flex items-center justify-center sm:justify-start pt-1 sm:pt-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] sm:min-h-[38px] w-full sm:w-auto rounded-lg bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0] active:scale-[0.98] font-bold text-xs transition-colors focus-visible:outline-2 focus-visible:outline-[#22C55E]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
