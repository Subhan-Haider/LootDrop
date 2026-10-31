import React from 'react';
import { GameItem } from '@/types/game';
import { GameCard } from './GameCard';

interface GameGridProps {
  games: GameItem[];
  className?: string;
}

export function GameGrid({ games, className = '' }: GameGridProps) {
  return (
    <div
      className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 ${className}`}
    >
      {games.map(game => (
        <GameCard key={game.id} game={game} />
      ))}
    </div>
  );
}
