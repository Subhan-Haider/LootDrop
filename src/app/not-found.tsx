import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { 
  Home,
  Gift,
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

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF8] text-[#17211B]">
      <Header />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 flex flex-col items-center justify-center text-center space-y-8">
        {/* Visual Hero / Radar Graphic */}
        <section className="text-center space-y-6 max-w-xl mx-auto">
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
              The page or giveaway you were hunting down has expired, respawned elsewhere, or never existed in this realm. Don&apos;t worry &mdash; there is plenty of fresh loot waiting for you.
            </p>
          </div>
        </section>

        {/* Clean Action Navigation */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-sm transition-all shadow-sm active:scale-95"
          >
            <Home className="w-4 h-4" />
            <span>Return to Home Base</span>
          </Link>

          <Link
            href="/free-games"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white border border-[#E5EAE5] hover:bg-[#F8FAF8] text-[#17211B] font-bold text-sm transition-all shadow-2xs active:scale-95"
          >
            <Gift className="w-4 h-4 text-[#15803D]" />
            <span>Claim Free Games</span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
