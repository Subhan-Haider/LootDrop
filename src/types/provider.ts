export interface EpicPromotionRecord {
  id: string;
  title: string;
  description?: string;
  productSlug?: string | null;
  urlSlug?: string | null;
  offerMappings?: Array<{ pageSlug: string; pageType: string }>;
  catalogNs?: {
    mappings?: Array<{ pageSlug: string; pageType: string }>;
  };
  keyImages?: Array<{ type: string; url: string }>;
  price?: {
    totalPrice?: {
      discountPrice?: number;
      originalPrice?: number;
      currencyCode?: string;
    };
  };
  promotions?: {
    promotionalOffers?: Array<{
      promotionalOffers: Array<{
        startDate: string;
        endDate: string;
        discountSetting?: {
          discountType: string;
          discountPercentage: number;
        };
      }>;
    }>;
    upcomingPromotionalOffers?: Array<{
      promotionalOffers: Array<{
        startDate: string;
        endDate: string;
        discountSetting?: {
          discountType: string;
          discountPercentage: number;
        };
      }>;
    }>;
  };
}

export interface SteamFeaturedItem {
  id: number;
  name: string;
  discounted: boolean;
  discount_percent: number;
  original_price: number;
  final_price: number;
  currency: string;
  large_capsule_image?: string;
  header_image?: string;
  discount_expiration?: number;
}

export interface CheapSharkDealItem {
  internalName: string;
  title: string;
  dealID: string;
  storeID: string;
  gameID: string;
  salePrice: string;
  normalPrice: string;
  savings: string;
  dealRating: string;
  metacriticScore?: string;
  steamRatingPercent?: string;
  steamRatingText?: string;
  steamAppID?: string;
  releaseDate?: number;
  thumb: string;
}
