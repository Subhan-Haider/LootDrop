export type GameType = 'giveaway' | 'free-to-play' | 'on-sale' | 'deal' | 'upcoming';

export type StoreName =
  | 'Epic Games Store'
  | 'Steam'
  | 'GOG'
  | 'Humble Store'
  | 'GreenManGaming'
  | 'Fanatical'
  | 'Gamesplanet'
  | 'Other';

export type CurrencyMode = 'USD' | 'CAD';

export interface GameItem {
  id: string;
  title: string;
  slug?: string;
  description?: string;
  imageUrl: string;
  storeName: StoreName;
  storeUrl: string;
  gameType: GameType;
  originalPrice: number | null;
  currentPrice: number | null;
  currency: string;
  discountPercent: number | null;
  promotionStart: string | null; // ISO 8601
  promotionEnd: string | null;   // ISO 8601
  historicalLow: number | null;
  historicalLowCurrency: string | null;
  isGiveaway: boolean;
  isFreeToPlay: boolean;
  isUpcoming: boolean;
  isEndingSoon: boolean;
  lastUpdated: string;
  source: 'epic' | 'steam' | 'cheapshark';
  dealRating?: number | null;
  metacriticScore?: number | null;
  steamRatingPercent?: number | null;
  score: number; // 0-100 deterministic ranking score
}

export interface GamesDataResponse {
  lastUpdated: string;
  cached: boolean;
  expiresInSeconds: number;
  items: GameItem[];
  stats: {
    totalFreeToKeep: number;
    totalUpcoming: number;
    totalFreeToPlay: number;
    totalDeals: number;
    totalEndingSoon: number;
    maxDiscount: number;
  };
}

export interface FilterOptions {
  searchQuery?: string;
  store?: string;
  category?: 'all' | 'free-to-keep' | 'free-to-play' | 'upcoming' | 'ending-soon';
  minDiscount?: number;
  maxPrice?: number;
  sortBy?: 'best-deal' | 'discount' | 'price-low' | 'ending-soon';
}
