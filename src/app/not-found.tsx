import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { NotFoundActions } from '@/components/NotFoundActions';
import { 
  Gift, 
  Tag, 
  Puzzle, 
  ShieldCheck, 
  ArrowUpRight, 
  Gamepad2,
  AlertTriangle
} from 'lucide-react';

export const metadata: Metadata = {
  title: '404 - Loot Not Found | LootOps',
  description:
    'The loot drop or page you are looking for has expired, moved, or does not exist. Discover free PC games, giveaways, and verified discounts.',
  robots: {
    index: false,
    follow: false,
  },
};

const POPULAR_DESTINATIONS = [
  {
    title: '100% Free Games',
    description: 'Claim limited-time free-to-keep games on Epic Games Store, Steam, and verified platforms.',
    href: '/free-games',
    icon: Gift,
    badge: 'Updated Daily',
    badgeColor: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
  },
  {
    title: 'Top PC Game Deals',
    description: 'Browse massive discounts, historical lows, and price cuts across authorized digital storefronts.',
    href: '/deals',
    icon: Tag,
    badge: 'Verified Deals',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    title: 'Browser Extensions',
    description: 'Get instant desktop notifications as soon as new free games drop on Epic and Steam.',
    href: '/#extensions',
    icon: Puzzle,
    badge: 'Chrome, Firefox, Edge',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    title: 'About LootOps',
    description: 'Learn why our community trusts LootOps: zero unauthorized key resellers, 100% legitimate links.',
    href: '/about',
    icon: ShieldCheck,
    badge: '100% Legit',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
  },
];

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF8] text-[#17211B]">
      <Header />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 flex flex-col items-center justify-center space-y-12">
        {/* Visual Hero / Radar Graphic */}
        <section className="text-center space-y-6 max-w-3xl mx-auto">
          {/* Gaming Radar HUD Badge */}
          <div className="relative inline-flex items-center justify-center">
            {/* Glow Aura */}
            <div className="absolute -inset-4 bg-gradient-to-r from-[#DCFCE7] via-[#86EFAC]/50 to-[#DCFCE7] rounded-full blur-xl opacity-70 pointer-events-none" />

            <div className="relative flex flex-col items-center">
              {/* Radar Crosshair / Icon */}
              <div className="relative w-20 h-20 rounded-2xl bg-white border border-[#BBF7D0] shadow-sm flex items-center justify-center mb-4">
                <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#15803D]" />
                </span>
                <div className="w-12 h-12 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
                  <Gamepad2 className="w-7 h-7" />
                </div>
              </div>

              {/* Status Code Indicator */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E5EAE5] shadow-2xs text-xs font-mono font-semibold text-[#68736B]">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <span>ERROR CODE: 0x404 // TARGET_LOST</span>
              </div>
            </div>
          </div>

          {/* Big Graphic 404 Headline */}
          <div className="space-y-3">
            <div className="text-7xl sm:text-8xl md:text-9xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-[#15803D] via-[#22C55E] to-[#166534] select-none">
              404
            </div>

            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#17211B] tracking-tight">
              Loot Not Found: Quest Objective Missing
            </h1>

            <p className="text-sm sm:text-base md:text-lg text-[#68736B] max-w-xl mx-auto leading-relaxed">
              The page or giveaway you were hunting down has expired, respawned elsewhere, or never existed in this realm. Don&apos;t worry — there is plenty of fresh loot waiting for you.
            </p>
          </div>
        </section>

        {/* Search, Action Buttons & Easter Egg Roll */}
        <NotFoundActions />

        {/* Popular Loot Zones Section */}
        <section className="w-full pt-6 space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-[#17211B]">
              Popular Loot Zones
            </h2>
            <p className="text-xs sm:text-sm text-[#68736B]">
              Jump straight into our active trackers and verified deals
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {POPULAR_DESTINATIONS.map((dest) => {
              const Icon = dest.icon;
              return (
                <Link
                  key={dest.title}
                  href={dest.href}
                  className="group rounded-2xl bg-white border border-[#E5EAE5] hover:border-[#86EFAC] p-5 shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4 hover:-translate-y-0.5 active:scale-98"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#15803D] group-hover:scale-110 transition-transform duration-200 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${dest.badgeColor}`}>
                        {dest.badge}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-bold text-sm text-[#17211B] group-hover:text-[#15803D] transition-colors flex items-center gap-1">
                        <span>{dest.title}</span>
                      </h3>
                      <p className="text-xs text-[#68736B] leading-relaxed">
                        {dest.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#F1F5F1] flex items-center justify-between text-xs font-bold text-[#15803D]">
                    <span>Enter Zone</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
