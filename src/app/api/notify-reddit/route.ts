import { NextResponse } from 'next/server';
import { getAggregatedGamesData } from '@/lib/cache';
import { isOfficialFreeGame } from '@/lib/discord';
import {
  getRedditConfig,
  notifyOfficialFreeGamesToReddit,
} from '../../../lib/reddit';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    const config = getRedditConfig();
    if (!config) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Reddit bot is not configured. Please set REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, REDDIT_USERNAME, and REDDIT_PASSWORD in .env.local',
        },
        { status: 400 }
      );
    }

    const gamesData = await getAggregatedGamesData();
    const officialFreeGames = gamesData.items.filter(isOfficialFreeGame);

    const result = await notifyOfficialFreeGamesToReddit(gamesData.items, force);

    return NextResponse.json({
      success: result.success,
      subreddit: config.subreddit,
      postKind: config.postKind,
      officialFreeGamesFound: officialFreeGames.length,
      officialGames: officialFreeGames.map(g => ({
        title: g.title,
        store: g.storeName,
        url: g.storeUrl,
        expires: g.promotionEnd,
      })),
      newPostsCreated: result.sentCount,
      postedTitles: result.postedTitles,
      deletedExpiredCount: result.deletedCount,
      deletedExpiredTitles: result.deletedTitles,
      results: result.results,
      error: result.error,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to process Reddit bot dispatch',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}

