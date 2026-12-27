import { NextResponse } from 'next/server';
import { getAggregatedGamesData } from '@/lib/cache';
import {
  notifyOfficialFreeGames,
  getFreeGameDiscordWebhooks,
  isOfficialFreeGame,
} from '@/lib/discord';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    if (getFreeGameDiscordWebhooks().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Set DISCORD_WEBHOOK_URL to one or more valid Discord webhook URLs separated by commas',
        },
        { status: 400 }
      );
    }

    const gamesData = await getAggregatedGamesData();
    const officialFreeGames = gamesData.items.filter(isOfficialFreeGame);

    const result = await notifyOfficialFreeGames(gamesData.items, force);

    return NextResponse.json({
      success: true,
      webhookConfigured: true,
      officialFreeGamesFound: officialFreeGames.length,
      officialGames: officialFreeGames.map(g => ({
        title: g.title,
        store: g.storeName,
        url: g.storeUrl,
        expires: g.promotionEnd,
      })),
      newNotificationsSent: result.sentCount,
      notifiedTitles: result.notifiedTitles,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: (error instanceof Error && error.message) || 'Failed to process Discord notification',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
