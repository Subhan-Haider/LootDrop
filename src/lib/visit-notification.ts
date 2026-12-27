import { NextRequest, NextResponse } from 'next/server';
import { getDiscordWebhooks } from './discord-webhooks';

// 5-second cooldown per IP to prevent rapid flooding while staying responsive for testing
const COOLDOWN_MS = 2 * 1000;
const ipCooldownMap = new Map<string, number>();

function isKnownBot(ua: string): boolean {
  const lower = ua.toLowerCase();
  return (
    lower.includes('googlebot') ||
    lower.includes('bingbot') ||
    lower.includes('yandex') ||
    lower.includes('baiduspider') ||
    lower.includes('duckduckbot') ||
    lower.includes('semrush') ||
    lower.includes('ahrefs') ||
    lower.includes('uptimerobot') ||
    lower.includes('headlesschrome')
  );
}

function parseUserAgent(ua: string): { device: string; browser: string; os: string } {
  let device = 'Desktop';
  if (/mobile|android|iphone|ipod/i.test(ua)) device = 'Mobile 📱';
  else if (/ipad|tablet/i.test(ua)) device = 'Tablet 📲';
  else device = 'Desktop 💻';

  let browser = 'Unknown Browser';
  if (/edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/chrome|crios/i.test(ua)) browser = 'Google Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Mozilla Firefox';
  else if (/safari/i.test(ua)) browser = 'Apple Safari';
  else if (/opera|opr/i.test(ua)) browser = 'Opera';

  let os = 'Unknown OS';
  if (/windows/i.test(ua)) os = 'Windows';
  else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  return { device, browser, os };
}

function formatCountry(countryCode?: string | null, city?: string | null): string {
  if (!countryCode || countryCode === 'XX') {
    return '🌍 Global / Direct';
  }

  // Convert 2-letter country code to Unicode Flag Emoji
  const flag = countryCode
    .toUpperCase()
    .split('')
    .map(char => String.fromCodePoint(127397 + char.charCodeAt(0)))
    .join('');

  if (city && city.trim().length > 0) {
    return `${flag} ${city}, ${countryCode.toUpperCase()}`;
  }

  return `${flag} ${countryCode.toUpperCase()}`;
}

function formatReferrer(raw?: string | null): string {
  if (!raw || raw.trim().length === 0) return 'Direct / Bookmark 🔖';
  try {
    const url = new URL(raw);
    if (url.hostname.includes('google')) return 'Google Search 🔍';
    if (url.hostname.includes('bing')) return 'Bing Search 🔍';
    if (url.hostname.includes('reddit')) return 'Reddit 👽';
    if (url.hostname.includes('twitter') || url.hostname.includes('x.com')) return 'X / Twitter 🐦';
    if (url.hostname.includes('youtube')) return 'YouTube 📺';
    if (url.hostname.includes('discord')) return 'Discord 💬';
    return url.hostname;
  } catch {
    return raw.substring(0, 50);
  }
}

export async function handleVisitNotification(req: NextRequest) {
  try {
    const webhooks = getDiscordWebhooks(
      process.env.ADMIN_DISCORD_WEBHOOK_URLS,
      process.env.ADMIN_DISCORD_WEBHOOK_URL
    );
    if (webhooks.length === 0) {
      console.warn('[Admin Visitor Notification] No valid admin Discord webhook configured.');
      return NextResponse.json({ ok: true, skipped: 'no_webhook' });
    }

    const body = await req.json().catch(() => ({}));
    const path = typeof body.path === 'string' ? body.path : '/';
    const referrer = typeof body.referrer === 'string' ? body.referrer : '';
    const screen = typeof body.screen === 'string' ? body.screen : '';

    const ua = req.headers.get('user-agent') || '';
    if (isKnownBot(ua)) {
      return NextResponse.json({ ok: true, skipped: 'bot' });
    }

    const ip =
      req.headers.get('cf-connecting-ip') ||
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      '127.0.0.1';

    const isLocalhost = ip === '127.0.0.1' || ip === '::1' || ip === 'localhost';
    const cooldownKey = `${ip}:${path}`;
    const now = Date.now();
    const lastSeen = ipCooldownMap.get(ip);
    if (!isLocalhost && lastSeen && now - lastSeen < COOLDOWN_MS) {
      console.log(`[Admin Visitor Notification] Rate limited IP ${cooldownKey} (cooldown active)`);
      return NextResponse.json({ ok: true, rateLimited: true });
    }
    ipCooldownMap.set(ip, now);

    // Clean up old IP entries periodically
    if (ipCooldownMap.size > 500) {
      for (const [key, timestamp] of ipCooldownMap.entries()) {
        if (now - timestamp > COOLDOWN_MS) {
          ipCooldownMap.delete(key);
        }
      }
    }

    const countryCode = req.headers.get('cf-ipcountry');
    const city = req.headers.get('cf-ipcity');
    const locationStr = formatCountry(countryCode, city);
    const { device, browser, os } = parseUserAgent(ua);
    const trafficSource = formatReferrer(referrer);

    const rawMention = process.env.ADMIN_DISCORD_MENTION;
    // Default to '@here' so Discord pushes chime sound, desktop banner, and mobile alert to admin,
    // or allow disabling by setting ADMIN_DISCORD_MENTION=off or none
    let pingMention = '@here ';
    if (rawMention !== undefined) {
      const trimmed = rawMention.trim();
      if (trimmed === '' || trimmed.toLowerCase() === 'off' || trimmed.toLowerCase() === 'none') {
        pingMention = '';
      } else {
        pingMention = `${trimmed} `;
      }
    }

    const contentText = `${pingMention}🔔 **New Visitor Alert:** A user just arrived on \`${path}\` (${locationStr})`;

    const embed = {
      username: 'LootOps Live Traffic',
      avatar_url: 'https://lootops.me/icon.png',
      content: contentText,
      allowed_mentions: { parse: ['everyone', 'users', 'roles'] },
      embeds: [
        {
          title: '🟢 New Website Visitor',
          description: `A user is currently browsing **LootOps**!`,
          color: 0x15803d, // Emerald Green
          fields: [
            {
              name: '📍 Landing Page',
              value: `\`${path}\``,
              inline: true,
            },
            {
              name: '🌍 Location',
              value: locationStr,
              inline: true,
            },
            {
              name: '🔗 Traffic Source',
              value: trafficSource,
              inline: true,
            },
            {
              name: '💻 Device & OS',
              value: `${device} (${os})`,
              inline: true,
            },
            {
              name: '🌐 Browser',
              value: browser,
              inline: true,
            },
            {
              name: '📐 Screen Resolution',
              value: screen ? `\`${screen}\`` : 'Unknown',
              inline: true,
            },
            {
              name: '🛡️ IP Address',
              value: `\`${ip}\``,
              inline: true,
            },
            {
              name: '🕒 Timestamp',
              value: `<t:${Math.floor(Date.now() / 1000)}:R>`,
              inline: true,
            },
          ],
          footer: {
            text: 'LootOps Admin Visitor Notification • lootops.me',
            icon_url: 'https://lootops.me/icon.png',
          },
          timestamp: new Date().toISOString(),
        },
      ],
    };

    console.log(`[Admin Visitor Notification] Sending alert for path: ${path} (IP: ${ip}, Loc: ${locationStr})`);

    const payload = JSON.stringify(embed);
    const deliveries = await Promise.allSettled(webhooks.map(async ({ url }) => {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) {
        console.warn(`[Admin Visitor Notification] Discord webhook returned HTTP ${response.status}`);
      }
    }));

    if (deliveries.some(delivery => delivery.status === 'rejected')) {
      console.warn('[Admin Visitor Notification] Error sending Discord webhook');
      if (deliveries.every(delivery => delivery.status === 'rejected')) {
        return NextResponse.json({ ok: false }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Admin Visitor Tracker Error]:', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

