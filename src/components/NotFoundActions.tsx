'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Search, 
  Home, 
  Gift, 
  Tag, 
  Dices, 
  Sparkles, 
  ArrowRight, 
  Compass
} from 'lucide-react';

const SUGGESTIONS = [
  'Epic Games',
  'Steam Giveaways',
  'Under $10',
  'Deep Discounts',
  'Indie Gems'
];

interface LootRoll {
  roll: number;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  rarityColor: string;
  title: string;
  description: string;
  actionText: string;
  href: string;
}

const LOOT_ROLLS: LootRoll[] = [
  {
    roll: 20,
    rarity: 'Legendary',
    rarityColor: 'text-amber-600 bg-amber-50 border-amber-200',
    title: 'Critical Roll! (d20 = 20)',
    description: 'You stumbled upon free-to-keep PC games currently active on Epic Games & Steam!',
    actionText: 'Claim Free Games',
    href: '/free-games'
  },
  {
    roll: 18,
    rarity: 'Epic',
    rarityColor: 'text-purple-600 bg-purple-50 border-purple-200',
    title: 'Deep Discounts Unlocked (d20 = 18)',
    description: 'Uncovered historical low prices across verified digital storefronts.',
    actionText: 'Browse Top Deals',
    href: '/deals?sort=highest-discount'
  },
  {
    roll: 14,
    rarity: 'Rare',
    rarityColor: 'text-blue-600 bg-blue-50 border-blue-200',
    title: 'Secret Weapon Equipped (d20 = 14)',
    description: 'Get real-time browser alerts when new giveaways drop so you never miss a title.',
    actionText: 'Get Browser Extension',
    href: '/#extensions'
  },
  {
    roll: 10,
    rarity: 'Common',
    rarityColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    title: 'Safe Haven Found (d20 = 10)',
    description: 'The fog clears and points back to the LootOps main operations deck.',
    actionText: 'Return to Home',
    href: '/'
  }
];

export function NotFoundActions() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isRolling, setIsRolling] = useState(false);
  const [currentRoll, setCurrentRoll] = useState<LootRoll | null>(null);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/deals?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/deals');
    }
  };

  const handleQuickTag = (tag: string) => {
    router.push(`/deals?q=${encodeURIComponent(tag)}`);
  };

  const handleRollDice = () => {
    if (isRolling) return;
    setIsRolling(true);
    let count = 0;
    const interval = setInterval(() => {
      const randomIdx = Math.floor(Math.random() * LOOT_ROLLS.length);
      setCurrentRoll(LOOT_ROLLS[randomIdx]);
      count++;
      if (count >= 6) {
        clearInterval(interval);
        setIsRolling(false);
      }
    }, 90);
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-8">
      {/* Search Input Bar */}
      <form onSubmit={handleSearchSubmit} className="relative group">
        <div className="relative flex items-center">
          <Search className="absolute left-4 w-5 h-5 text-[#68736B] pointer-events-none group-focus-within:text-[#15803D] transition-colors" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search deals, games, or stores (e.g., Steam, Cyberpunk, Free)..."
            className="w-full min-h-[50px] pl-12 pr-28 py-3 bg-white text-[#17211B] placeholder-[#68736B]/80 text-base sm:text-sm rounded-xl border border-[#E5EAE5] shadow-xs focus:border-[#22C55E] focus:ring-4 focus:ring-[#DCFCE7]/60 outline-none transition-all"
            aria-label="Search games or deals from 404 page"
          />
          <button
            type="submit"
            className="absolute right-2 min-h-[38px] px-4 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold shadow-2xs hover:shadow-xs transition-all active:scale-95 flex items-center gap-1.5"
          >
            <span>Search</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="mt-3 flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-[#68736B] font-medium mr-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#15803D]" />
            Suggestions:
          </span>
          {SUGGESTIONS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => handleQuickTag(tag)}
              className="text-xs px-2.5 py-1 rounded-full bg-white border border-[#E5EAE5] text-[#17211B] hover:border-[#15803D] hover:text-[#15803D] hover:bg-[#F0FDF4] transition-colors min-h-[32px] sm:min-h-0 flex items-center cursor-pointer shadow-2xs"
            >
              {tag}
            </button>
          ))}
        </div>
      </form>

      {/* Main Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          href="/"
          className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-bold text-sm shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-2 group active:scale-95"
        >
          <Home className="w-4 h-4 transition-transform group-hover:-translate-y-0.5" />
          <span>Return to Home Base</span>
        </Link>

        <Link
          href="/free-games"
          className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-white hover:bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0] hover:border-[#15803D] font-bold text-sm shadow-2xs hover:shadow-xs transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Gift className="w-4 h-4 text-[#15803D]" />
          <span>Claim Free Games</span>
        </Link>

        <Link
          href="/deals"
          className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-xl bg-white hover:bg-[#F8FAF8] text-[#17211B] border border-[#E5EAE5] hover:border-[#CBD5E1] font-bold text-sm shadow-2xs hover:shadow-xs transition-all flex items-center justify-center gap-2 active:scale-95"
        >
          <Tag className="w-4 h-4 text-[#68736B]" />
          <span>Explore All Deals</span>
        </Link>
      </div>

      {/* Interactive Easter Egg: Roll for Loot */}
      <div className="pt-2">
        <div className="rounded-2xl bg-gradient-to-r from-[#F0FDF4] via-white to-[#F0FDF4] border border-[#DCFCE7] p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider text-[#15803D] bg-white px-2 py-0.5 rounded-md border border-[#BBF7D0]">
                  <Compass className="w-3.5 h-3.5" />
                  Lost Traveler Perk
                </span>
                <span className="text-xs text-[#68736B]">Instant Teleport</span>
              </div>
              <h3 className="text-sm font-bold text-[#17211B]">
                Feeling Lucky? Roll for Random Loot
              </h3>
              <p className="text-xs text-[#68736B]">
                Cast the LootOps gamer dice to discover a curated giveaway, deep discount, or hidden treasure.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRollDice}
              disabled={isRolling}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-[#DCFCE7]/40 border border-[#86EFAC] text-[#15803D] font-bold text-xs sm:text-sm shadow-2xs hover:shadow-xs transition-all flex items-center justify-center gap-2 self-start sm:self-auto shrink-0 cursor-pointer active:scale-95 disabled:opacity-60"
            >
              <Dices className={`w-4 h-4 ${isRolling ? 'animate-spin' : ''}`} />
              <span>{isRolling ? 'Rolling Dice...' : currentRoll ? 'Roll Again' : 'Roll for Loot'}</span>
            </button>
          </div>

          {/* Roll Result Display */}
          {currentRoll && (
            <div className="mt-4 pt-4 border-t border-[#DCFCE7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${currentRoll.rarityColor}`}>
                    {currentRoll.rarity}
                  </span>
                  <span className="text-xs font-bold text-[#17211B]">{currentRoll.title}</span>
                </div>
                <p className="text-xs text-[#68736B]">{currentRoll.description}</p>
              </div>

              <Link
                href={currentRoll.href}
                className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold shadow-2xs hover:shadow-xs transition-all flex items-center gap-1.5 shrink-0"
              >
                <span>{currentRoll.actionText}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
