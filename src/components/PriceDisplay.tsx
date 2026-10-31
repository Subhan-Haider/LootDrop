'use client';

import React from 'react';
import { useCurrency } from '@/lib/context/CurrencyContext';

interface PriceDisplayProps {
  originalPrice: number | null;
  currentPrice: number | null;
  isFree?: boolean;
  currency?: string;
}

export function PriceDisplay({
  originalPrice,
  currentPrice,
  isFree = false,
}: PriceDisplayProps) {
  const { formatPrice } = useCurrency();

  if (isFree || currentPrice === 0) {
    return (
      <div className="flex flex-col justify-center min-w-0">
        {originalPrice !== null && originalPrice > 0 && (
          <span className="text-xs text-[#68736B] line-through leading-tight">
            {formatPrice(originalPrice)}
          </span>
        )}
        <span className="text-base font-extrabold text-[#15803D] leading-tight">
          Free
        </span>
      </div>
    );
  }

  if (currentPrice === null || currentPrice === undefined) {
    return <span className="text-sm font-semibold text-[#68736B]">Price N/A</span>;
  }

  const hasDiscount = originalPrice !== null && originalPrice > currentPrice;

  return (
    <div className="flex flex-col justify-center min-w-0">
      {hasDiscount && (
        <span className="text-xs text-[#68736B] line-through leading-tight">
          {formatPrice(originalPrice)}
        </span>
      )}
      <div className="flex items-baseline gap-1 leading-tight">
        <span className="text-base font-extrabold text-[#17211B]">
          {formatPrice(currentPrice)}
        </span>
      </div>
    </div>
  );
}
