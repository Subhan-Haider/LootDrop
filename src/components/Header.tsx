'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Gamepad2, Gift, Tag, Menu, X, RefreshCw } from 'lucide-react';
import { useCurrency } from '@/lib/context/CurrencyContext';

interface HeaderProps {
  lastUpdated?: string;
  onRefresh?: () => Promise<void>;
  isRefreshing?: boolean;
}

export function Header({ lastUpdated, onRefresh, isRefreshing = false }: HeaderProps) {
  const pathname = usePathname();
  const { currency, toggleCurrency } = useCurrency();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Free Games', href: '/free-games' },
    { name: 'All Deals', href: '/deals' },
  ];

  const handleHomeNavigation = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setMobileMenuOpen(false);
  };

  const formatLastUpdated = (iso?: string) => {
    if (!iso) return 'Just now';
    try {
      const date = new Date(iso);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'Just now';
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-[#E5EAE5] shadow-2xs" suppressHydrationWarning>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" suppressHydrationWarning>
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link
            href="/"
            onClick={handleHomeNavigation}
            className="flex items-center gap-2.5 group cursor-pointer"
            aria-label="LootOps Home - Start of page"
          >
            <Image
              src="/logo.png"
              alt="LootOps Logo"
              width={34}
              height={34}
              className="w-8.5 h-8.5 object-contain rounded-lg group-hover:scale-105 transition-transform"
              priority
            />
            <span className="font-extrabold text-xl text-[#17211B] tracking-tight group-hover:text-[#15803D] transition-colors">
              LootOps
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map(link => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={link.href === '/' ? handleHomeNavigation : undefined}
                  className={`px-3 py-1.5 rounded-md text-sm font-semibold transition-colors ${isActive
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : 'text-[#68736B] hover:text-[#17211B] hover:bg-[#F8FAF8]'
                    }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="hidden sm:flex items-center gap-3" suppressHydrationWarning>
            {/* Currency toggle */}
            <button
              type="button"
              onClick={toggleCurrency}
              className="px-2.5 py-1 text-xs font-bold rounded-md bg-[#F8FAF8] border border-[#E5EAE5] text-[#17211B] hover:bg-[#DCFCE7] hover:text-[#15803D] transition-colors"
              title="Toggle USD / CAD pricing"
              aria-label="Toggle currency"
            >
              {currency}
            </button>

            {/* Refresh indicator */}
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-[#68736B] hover:text-[#17211B] rounded-md hover:bg-[#F8FAF8] transition-colors disabled:opacity-50"
                suppressHydrationWarning
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#15803D]' : ''}`} />
                <span className="hidden lg:inline text-[11px]" suppressHydrationWarning>
                  {isRefreshing ? 'Updating...' : `Updated ${formatLastUpdated(lastUpdated)}`}
                </span>
              </button>
            )}
          </div>

          {/* Mobile menu button & currency toggle */}
          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleCurrency}
              className="px-2.5 py-2 min-h-[44px] min-w-[44px] flex items-center justify-center text-xs font-bold rounded-lg bg-[#F8FAF8] border border-[#E5EAE5] text-[#15803D] active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#22C55E]"
              aria-label={`Switch currency (currently ${currency})`}
            >
              {currency}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#68736B] hover:text-[#17211B] hover:bg-[#F8FAF8] active:bg-[#E5EAE5] transition-colors focus-visible:outline-2 focus-visible:outline-[#22C55E]"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5EAE5] bg-white px-4 py-3 space-y-1.5 shadow-lg animate-in fade-in slide-in-from-top-1 duration-150">
          {navLinks.map(link => {
            const isActive = pathname === link.href;
            const Icon = link.href === '/' ? Gamepad2 : link.href === '/free-games' ? Gift : Tag;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={link.href === '/' ? handleHomeNavigation : () => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-3 min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${isActive
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'text-[#68736B] hover:bg-[#F8FAF8] hover:text-[#17211B] active:bg-[#E5EAE5]'
                  }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#15803D]' : 'text-[#68736B]'}`} />
                <span>{link.name}</span>
              </Link>
            );
          })}
          {onRefresh && (
            <div className="pt-2.5 mt-1 border-t border-[#E5EAE5] flex items-center justify-between text-xs text-[#68736B]">
              <span suppressHydrationWarning>Updated: {formatLastUpdated(lastUpdated)}</span>
              <button
                type="button"
                onClick={() => {
                  onRefresh();
                  setMobileMenuOpen(false);
                }}
                className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-[#15803D] font-bold active:opacity-70 focus-visible:outline-2 focus-visible:outline-[#22C55E]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
