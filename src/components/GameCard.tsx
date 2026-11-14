'use client';



import React, { useState, useEffect } from 'react';

import { GameItem } from '@/types/game';

import { StatusBadge } from './StatusBadge';

import { PriceDisplay } from './PriceDisplay';

import { formatTimeRemaining } from '@/lib/format';

import { useCurrency } from '@/lib/context/CurrencyContext';
import { optimizeImageUrl } from '@/lib/cdn';

import { ExternalLink, Clock, TrendingDown, Gamepad2 } from 'lucide-react';



interface GameCardProps {

  game: GameItem;

}



export function GameCard({ game }: GameCardProps) {

  const { formatPrice } = useCurrency();

  const [imgSrc, setImgSrc] = useState<string>(() => optimizeImageUrl(game.imageUrl, 384));

  const [hasFailed, setHasFailed] = useState(false);



  // Sync state if game.imageUrl prop updates

  useEffect(() => {

    setImgSrc(optimizeImageUrl(game.imageUrl, 384));

    setHasFailed(false);

  }, [game.imageUrl]);



  const handleImageError = () => {

    // Immediately display the polished placeholder to prevent browser's native broken image glyph

    setHasFailed(true);

  };



  const [timeRemaining, setTimeRemaining] = useState(() => ({

    isUrgent: false,

    label: '',

    isExpired: false,

  }));



  useEffect(() => {

    setTimeRemaining(formatTimeRemaining(game.isUpcoming ? game.promotionStart : game.promotionEnd));

  }, [game.isUpcoming, game.promotionStart, game.promotionEnd]);



  const getActionLabel = () => {

    if (game.isGiveaway) return 'Claim';

    if (game.isUpcoming) return 'View';

    if (game.isFreeToPlay) return 'Play Free';

    return 'View Deal';

  };



  const isHistoricalLow =

    game.historicalLow !== null &&

    game.currentPrice !== null &&

    game.currentPrice > 0 &&

    game.currentPrice <= game.historicalLow + 0.05;



  return (

    <article className="group flex flex-col rounded-2xl bg-white border border-[#E4EAE3] shadow-[0_1px_3px_rgba(23,33,27,0.05)] hover:-translate-y-1 hover:border-[#C5DCCB] hover:shadow-[0_14px_32px_rgba(23,33,27,0.10)] transition-all duration-200 overflow-hidden h-full">

      {/* 1. Game Cover Image */}

      <div className="relative aspect-[16/9] w-full bg-[#EFF3EF] overflow-hidden">

        {hasFailed || !imgSrc ? (

          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F8F4] via-[#EAF3EC] to-[#F7F9F7] text-[#526056] p-4 text-center select-none">

            <div className="p-2.5 rounded-full bg-white border border-[#D5E6D9] mb-2 shadow-sm">

              <Gamepad2 className="w-6 h-6 text-[#15803D]" />

            </div>

            <span className="text-xs font-bold text-[#17211B] line-clamp-2 px-2 tracking-wide">

              {game.title}

            </span>

            <span className="text-[10px] text-[#758078] mt-1 uppercase font-semibold tracking-wider">

              {game.storeName}

            </span>

          </div>

        ) : (

          <img

            src={imgSrc}

            alt={game.title}

            loading="lazy"

            decoding="async"

            onError={handleImageError}

            className="w-full h-full object-cover"

          />

        )}



        {/* 2. Top Status Badge */}

        <div className="absolute top-2 left-2 flex items-center gap-1.5">

          <StatusBadge

            gameType={game.gameType}

            discountPercent={game.discountPercent}

            isEndingSoon={game.isEndingSoon}

          />

        </div>



        {/* Store badge on top right */}

        <div className="absolute top-2 right-2">

          <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-white/95 backdrop-blur-xs text-[#17211B] border border-[#E5EAE5] shadow-2xs">

            {game.storeName}

          </span>

        </div>

      </div>



      {/* Card Content */}

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">

        <div>

          {/* 3. Title */}

          <h3

            className="font-bold text-[15px] sm:text-[16px] text-[#17211B] line-clamp-2 hover:text-[#15803D] transition-colors leading-snug break-words"

            title={game.title}

          >

            {game.title}

          </h3>



          {/* Expiration or Start Timestamp */}

          {timeRemaining.label && (

            <div className="mt-1 flex items-center gap-1 text-xs text-[#68736B]">

              <Clock className="w-3.5 h-3.5 text-[#15803D] shrink-0" />

              <span suppressHydrationWarning className={timeRemaining.isUrgent ? 'text-[#B91C1C] font-semibold' : ''}>

                {game.isUpcoming ? `Starts in ${timeRemaining.label}` : timeRemaining.label}

              </span>

            </div>

          )}



          {/* Historical Low Badge */}

          {game.historicalLow !== null && (

            <div className="mt-1.5">

              {isHistoricalLow ? (

                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#166534] bg-[#DCFCE7] px-1.5 py-0.5 rounded border border-[#BBF7D0]">

                  <TrendingDown className="w-3 h-3 shrink-0" />

                  Historical Lowest Price

                </span>

              ) : (

                <span className="text-[11px] text-[#68736B]">

                  Historic low: {formatPrice(game.historicalLow)}

                </span>

              )}

            </div>

          )}

        </div>



        {/* Pricing & 8. Action Button */}

        <div className="pt-3 border-t border-[#E5EAE5] flex items-center justify-between gap-2 min-w-0">

          <PriceDisplay

            originalPrice={game.originalPrice}

            currentPrice={game.currentPrice}

            isFree={game.isGiveaway || game.isFreeToPlay}

            currency={game.currency}

          />



          <a

            href={game.storeUrl}

            target="_blank"

            rel="noopener noreferrer"

            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-[38px] rounded-lg text-xs font-bold transition-all bg-[#15803D] hover:bg-[#166534] text-white shadow-2xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] active:scale-[0.98] shrink-0 whitespace-nowrap"

            aria-label={`${getActionLabel()} for ${game.title} on ${game.storeName}`}

          >

            <span>{getActionLabel()}</span>

            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />

          </a>

        </div>

      </div>

    </article>

  );

}

