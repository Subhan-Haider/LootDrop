import { NextResponse } from 'next/server';
import { getAggregatedGamesData } from '@/lib/cache';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category'); // 'all' | 'free-to-keep' | 'free-to-play' | 'coming-soon' | 'ending-soon'
    const store = searchParams.get('store');

    const data = await getAggregatedGamesData();

    // Default 'all': active limited-time giveaways (Free to Keep) and limited-time free-to-play (Free Weekends)
    // Upcoming games are returned when explicitly requested under coming-soon or upcoming
    let items = data.items.filter(i => i.isGiveaway || i.isFreeToPlay);

    if (category === 'free-to-keep') {
      items = data.items.filter(i => i.isGiveaway && i.storeName !== 'Other');
    } else if (category === 'other' || category === 'third-party') {
      items = data.items.filter(i => i.isGiveaway && i.storeName === 'Other');
    } else if (category === 'free-to-play') {
      items = data.items.filter(i => i.isFreeToPlay);
    } else if (category === 'coming-soon' || category === 'upcoming') {
      items = data.items.filter(i => i.isUpcoming);
    } else if (category === 'ending-soon') {
      items = data.items.filter(i => i.isGiveaway && i.isEndingSoon);
    }

    if (store && store !== 'all') {
      items = items.filter(i => i.storeName.toLowerCase() === store.toLowerCase());
    }

    return NextResponse.json(
      {
        lastChecked: new Date().toISOString(),
        lastUpdated: data.lastUpdated,
        count: items.length,
        items,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error: any) {
    if (error?.digest === 'NEXT_PRERENDER_INTERRUPTED') {
      throw error;
    }
    return NextResponse.json({ error: 'Failed to retrieve free games.' }, { status: 500 });
  }
}
