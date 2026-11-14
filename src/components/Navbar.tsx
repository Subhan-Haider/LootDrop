'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Gamepad2, Gift, Flame, RefreshCw, Menu, X, DollarSign } from 'lucide-react';
import { useCurrency } from '@/lib/context/CurrencyContext';

interface NavbarProps {
  lastUpdated?: string;
  onRefresh?: () => Promise<void>;
  isRefreshing?: boolean;
}

export function Navbar({ lastUpdated, onRefresh, isRefreshing = false }: NavbarProps) {
  const pathname = usePathname();
  const { currency, toggleCurrency } = useCurrency();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { name: 'Home', href: '/', icon: Flame },
    { name: 'Free Games', href: '/free-games', icon: Gift },
    { name: 'All Deals', href: '/deals', icon: DollarSign },
  ];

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
    <header className="sticky top-0 z-50 w-full border-b border-[#E4EAE3] bg-white/90 backdrop-blur-xl shadow-[0_2px_16px_rgba(23,33,27,0.04)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-green-400 p-0.5 shadow-md shadow-emerald-900/10 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-white rounded-[10px] flex items-center justify-center">
                <Gamepad2 className="w-5 h-5 text-emerald-700 group-hover:text-green-500 transition-colors" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-600 bg-clip-text text-transparent">
                LootOps
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#758078] font-semibold -mt-1">
                PC Freebies & Deals
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map(link => {
              const isActive = pathname === link.href;
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${isActive
                      ? 'bg-[#E8F7ED] text-[#166534] shadow-sm border border-[#D5EFDE]'
                      : 'text-[#68736B] hover:text-[#17211B] hover:bg-[#F6F8F5]'
                    }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-[#15803D]' : 'text-[#89938B]'}`} />
                  <span>{link.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Currency Switcher */}
            <button
              onClick={toggleCurrency}
              type="button"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-[#E4EAE3] text-[#526056] hover:text-[#15803D] hover:border-[#B8D9C1] transition-colors"
              title="Click to toggle between USD and CAD pricing"
            >
              <span className="text-[#89938B]">Currency:</span>
              <span className="text-[#15803D]">{currency}</span>
            </button>

            {/* Refresh Button */}
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#E4EAE3] text-[#758078] hover:text-[#17211B] hover:border-[#CBD6CC] transition-colors disabled:opacity-50"
                title={`Last updated at ${lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : 'now'}. Click to refresh.`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#15803D]' : ''}`} />
                <span className="hidden lg:inline text-[11px] text-[#758078]">
                  {isRefreshing ? 'Updating...' : `Updated ${formatLastUpdated(lastUpdated)}`}
                </span>
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={toggleCurrency}
              className="px-2.5 py-1 text-xs font-bold rounded-lg bg-white border border-[#E4EAE3] text-[#15803D]"
            >
              {currency}
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-[#758078] hover:text-[#17211B] hover:bg-[#F6F8F5] focus:outline-none"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E4EAE3] bg-white/95 backdrop-blur-xl px-4 pt-3 pb-4 space-y-2 shadow-lg">
          {navLinks.map(link => {
            const isActive = pathname === link.href;
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all ${isActive
                      ? 'bg-[#E8F7ED] text-[#166534]'
                      : 'text-[#68736B] hover:bg-[#F6F8F5] hover:text-[#17211B]'
                  }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#15803D]' : 'text-[#89938B]'}`} />
                <span>{link.name}</span>
              </Link>
            );
          })}

          <div className="pt-2 border-t border-[#E4EAE3] flex items-center justify-between text-xs text-[#758078]">
            <span>Last updated: {formatLastUpdated(lastUpdated)}</span>
            {onRefresh && (
              <button
                onClick={() => {
                  onRefresh();
                  setMobileMenuOpen(false);
                }}
                disabled={isRefreshing}
                className="flex items-center gap-1 text-[#15803D] font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Refresh Now</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
