'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { CurrencyMode } from '@/types/game';

interface CurrencyContextType {
  currency: CurrencyMode;
  setCurrency: (currency: CurrencyMode) => void;
  toggleCurrency: () => void;
  formatPrice: (priceUSD: number, priceCAD?: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyMode>('USD');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('game_deals_currency');
      if (saved === 'USD' || saved === 'CAD') {
        setCurrencyState(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const setCurrency = (c: CurrencyMode) => {
    setCurrencyState(c);
    try {
      localStorage.setItem('game_deals_currency', c);
    } catch {
      // ignore
    }
  };

  const toggleCurrency = () => {
    setCurrency(currency === 'USD' ? 'CAD' : 'USD');
  };

  const formatPrice = (priceUSD: number, priceCAD?: number): string => {
    if (priceUSD === 0) return 'FREE';

    if (currency === 'CAD') {
      const finalCAD = priceCAD !== undefined ? priceCAD : Math.round(priceUSD * 1.36 * 100) / 100;
      return `CA$${finalCAD.toFixed(2)}`;
    }

    return `$${priceUSD.toFixed(2)}`;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, toggleCurrency, formatPrice }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
}
