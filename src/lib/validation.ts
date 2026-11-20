import { z } from 'zod';

export const EpicOfferSchema = z.object({
  id: z.string().optional(),
  title: z.string(),
  description: z.string().optional(),
  productSlug: z.string().nullable().optional(),
  urlSlug: z.string().nullable().optional(),
  offerMappings: z
    .array(z.object({ pageSlug: z.string(), pageType: z.string() }))
    .nullish(),
  catalogNs: z.object({
    mappings: z.array(z.object({ pageSlug: z.string() })).nullish(),
  }).nullish(),
  keyImages: z
    .array(z.object({ type: z.string(), url: z.string() }))
    .optional(),
  price: z
    .object({
      totalPrice: z
        .object({
          discountPrice: z.number().optional(),
          originalPrice: z.number().optional(),
          currencyCode: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
  promotions: z
    .object({
      promotionalOffers: z
        .array(
          z.object({
            promotionalOffers: z.array(
              z.object({
                startDate: z.string(),
                endDate: z.string(),
                discountSetting: z
                  .object({
                    discountType: z.string().optional(),
                    discountPercentage: z.number().optional(),
                  })
                  .optional(),
              })
            ),
          })
        )
        .optional(),
      upcomingPromotionalOffers: z
        .array(
          z.object({
            promotionalOffers: z.array(
              z.object({
                startDate: z.string(),
                endDate: z.string(),
                discountSetting: z
                  .object({
                    discountType: z.string().optional(),
                    discountPercentage: z.number().optional(),
                  })
                  .optional(),
              })
            ),
          })
        )
        .optional(),
    })
    .nullable()
    .optional(),
});

export const CheapSharkDealSchema = z.object({
  title: z.string(),
  dealID: z.string(),
  storeID: z.string(),
  gameID: z.string(),
  salePrice: z.string(),
  normalPrice: z.string(),
  savings: z.string(),
  isOnSale: z.string().optional(),
  dealRating: z.string().optional().default('0'),
  metacriticScore: z.string().optional(),
  steamRatingPercent: z.string().optional(),
  steamAppID: z.string().optional().nullable(),
  thumb: z.string().optional().default(''),
});

export function safeParseJson<T>(data: unknown, schema: z.ZodSchema<T>): T | null {
  const result = schema.safeParse(data);
  if (result.success) {
    return result.data;
  }
  return null;
}
