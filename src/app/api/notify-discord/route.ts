import { NextResponse } from 'next/server';
import { getAggregatedGamesData } from '@/lib/cache';
import {
  notifyOfficialFreeGames,
  getDiscordWebhookUrl,
  isOfficialFreeGame,
} from '@/lib/discord';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('force') === 'true';

    const webhookUrl = getDiscordWebhookUrl();
    if (!webhookUrl) {
      return NextResponse.json(
        {
          success: false,
          error: 'DISCORD_WEBHOOK_URL is not configured in .env.local',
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
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to process Discord notification',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
