import React from 'react';
import { GameType } from '@/types/game';

interface StatusBadgeProps {
  gameType: GameType;
  discountPercent?: number | null;
  isEndingSoon?: boolean;
}

export function StatusBadge({ gameType, discountPercent, isEndingSoon }: StatusBadgeProps) {
  if (gameType === 'giveaway') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold tracking-wide uppercase bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]">
        Free to Keep
      </span>
    );
  }

  if (gameType === 'upcoming') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold tracking-wide uppercase bg-amber-50 text-amber-800 border border-amber-200">
        Coming Soon
      </span>
    );
  }

  if (gameType === 'free-to-play') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-bold tracking-wide uppercase bg-sky-50 text-sky-800 border border-sky-200">
        Free to Play
      </span>
    );
  }

  if (gameType === 'on-sale' && discountPercent && discountPercent > 0) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]">
        -{discountPercent}%
      </span>
    );
  }

  return null;
}
