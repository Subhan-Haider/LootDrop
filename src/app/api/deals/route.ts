import { NextResponse } from 'next/server';
import { getAggregatedGamesData } from '@/lib/cache';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const store = searchParams.get('store');
    const minDiscount = searchParams.get('minDiscount') ? parseInt(searchParams.get('minDiscount')!, 10) : null;
    const maxPrice = searchParams.get('maxPrice') ? parseFloat(searchParams.get('maxPrice')!) : null;
    const sortBy = searchParams.get('sortBy') || 'best-deal';
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 100;

    const data = await getAggregatedGamesData();
    let items = data.items.filter(
      i => i.gameType === 'on-sale' || i.gameType === 'deal' || (!i.isGiveaway && !i.isFreeToPlay && !i.isUpcoming)
    );

    if (store && store !== 'all') {
      items = items.filter(i => i.storeName.toLowerCase() === store.toLowerCase());
    }

    if (minDiscount !== null && !isNaN(minDiscount)) {
      items = items.filter(i => (i.discountPercent ?? 0) >= minDiscount);
    }

    if (maxPrice !== null && !isNaN(maxPrice)) {
      items = items.filter(i => (i.currentPrice ?? Infinity) <= maxPrice);
    }

    // Sort
    items.sort((a, b) => {
      if (sortBy === 'discount') {
        return (b.discountPercent ?? 0) - (a.discountPercent ?? 0);
      }
      if (sortBy === 'price-low') {
        return (a.currentPrice ?? Infinity) - (b.currentPrice ?? Infinity);
      }
      if (sortBy === 'ending-soon') {
        const timeA = a.promotionEnd ? new Date(a.promotionEnd).getTime() : Infinity;
        const timeB = b.promotionEnd ? new Date(b.promotionEnd).getTime() : Infinity;
        return timeA - timeB;
      }
      // 'best-deal'
      return b.score - a.score;
    });

    return NextResponse.json(
      {
        lastUpdated: data.lastUpdated,
        count: items.length,
        items: items.slice(0, limit),
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error: any) {
    if (error?.digest === 'NEXT_PRERENDER_INTERRUPTED') {
      throw error;
    }
    return NextResponse.json({ error: 'Failed to retrieve deals.' }, { status: 500 });
  }
}
