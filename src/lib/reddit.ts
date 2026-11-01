import fs from 'fs';
import path from 'path';
import { GameItem } from '@/types/game';
import { isOfficialFreeGame } from '@/lib/discord';

const TRACKER_FILE = path.join(process.cwd(), 'data', 'notified_reddit.json');

export interface RedditConfig {
  clientId: string;
  clientSecret: string;
  username: string;
  password?: string;
  refreshToken?: string;
  subreddit: string;
  userAgent: string;
  postKind: 'link' | 'self';
}

export interface RedditSubmitResult {
  title: string;
  store: string;
  success: boolean;
  postUrl?: string;
  postId?: string;
  error?: string;
}

// In-memory token cache to prevent redundant token exchanges
let cachedAccessToken: string | null = null;
let tokenExpiresAt = 0;

// In-memory tracking set
const notifiedRedditKeys = new Set<string>();
let isLoaded = false;

export function resetRedditNotifiedState(): void {
  notifiedRedditKeys.clear();
  isLoaded = false;
  cachedAccessToken = null;
  tokenExpiresAt = 0;
}

export function loadNotifiedRedditKeys(): void {
  if (isLoaded) return;
  try {
    if (fs.existsSync(TRACKER_FILE)) {
      const content = fs.readFileSync(TRACKER_FILE, 'utf-8');
      const array = JSON.parse(content);
      if (Array.isArray(array)) {
        for (const k of array) {
          notifiedRedditKeys.add(k);
        }
      }
    }
  } catch (err) {
    console.warn('[Reddit Bot] Could not read notified tracking file:', err);
  }
  isLoaded = true;
}

export function saveNotifiedRedditKeys(): void {
  try {
    const dir = path.dirname(TRACKER_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      TRACKER_FILE,
      JSON.stringify(Array.from(notifiedRedditKeys), null, 2),
      'utf-8'
    );
  } catch (err) {
    console.warn('[Reddit Bot] Could not write notified tracking file:', err);
  }
}

/**
 * Returns Reddit configuration from environment variables if properly configured.
 */
export function getRedditConfig(): RedditConfig | null {
  const clientId = process.env.REDDIT_CLIENT_ID?.trim();
  const clientSecret = process.env.REDDIT_CLIENT_SECRET?.trim();
  const username = process.env.REDDIT_USERNAME?.trim();
  const password = process.env.REDDIT_PASSWORD?.trim();
  const refreshToken = process.env.REDDIT_REFRESH_TOKEN?.trim();
  const subreddit = (process.env.REDDIT_SUBREDDIT?.trim() || 'LootOps').replace(/^r\//i, '');
  const userAgent =
    process.env.REDDIT_USER_AGENT?.trim() ||
    `web:lootops-reddit-bot:v1.2.0 (by /u/${username || 'LootOps'})`;
  const postKind = (process.env.REDDIT_POST_KIND?.trim().toLowerCase() === 'self' ? 'self' : 'link') as 'link' | 'self';

  if (!clientId || !clientSecret || (!refreshToken && (!username || !password))) {
    return null;
  }

  return {
    clientId,
    clientSecret,
    username: username || '',
    password,
    refreshToken,
    subreddit,
    userAgent,
    postKind,
  };
}

/**
 * Obtain a valid OAuth2 Bearer token from Reddit.
 */
export async function getRedditAccessToken(config: RedditConfig): Promise<string> {
  const now = Date.now();
  if (cachedAccessToken && now < tokenExpiresAt - 60000) {
    return cachedAccessToken;
  }

  const authHeader = 'Basic ' + Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
  const params = new URLSearchParams();

  if (config.refreshToken) {
    params.append('grant_type', 'refresh_token');
    params.append('refresh_token', config.refreshToken);
  } else {
    params.append('grant_type', 'password');
    params.append('username', config.username);
    params.append('password', config.password || '');
  }

  const response = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': config.userAgent,
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Reddit OAuth2 Token error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  if (data.error) {
    throw new Error(`Reddit OAuth2 error: ${data.error} - ${data.message || ''}`);
  }

  cachedAccessToken = data.access_token;
  tokenExpiresAt = now + (data.expires_in || 3600) * 1000;
  return cachedAccessToken!;
}

/**
 * Standard title format used by r/FreeGameFindings & gaming subreddits:
 * e.g. "[Epic Games] Sorry We're Closed ($24.99 -> FREE / 100% OFF)"
 */
export function formatRedditTitle(game: GameItem): string {
  const store = game.storeName === 'Epic Games Store' ? 'Epic Games' : game.storeName;
  const pricePart =
    game.originalPrice && game.originalPrice > 0
      ? ` ($${game.originalPrice.toFixed(2)} -> FREE / 100% OFF)`
      : ' (100% OFF / Free to Keep)';
  return `[${store}] ${game.title}${pricePart}`;
}

/**
 * Markdown self-text body for Reddit submission.
 */
export function formatRedditSelfText(game: GameItem): string {
  const store = game.storeName;
  const expiryFormatted = game.promotionEnd
    ? new Date(game.promotionEnd).toUTCString()
    : 'Limited time promotion';

  const origPrice =
    game.originalPrice && game.originalPrice > 0
      ? `$${game.originalPrice.toFixed(2)} USD`
      : 'Free promotion';

  return `### 🎮 **[Claim ${game.title} on ${store}](${game.storeUrl})**

- **Store:** ${store}
- **Price:** **FREE / 100% OFF** (Regular price: ~~${origPrice}~~)
- **Promotion Expiration:** ${expiryFormatted}
- **Status:** Permanent Keep-Forever License

---

*This free game was automatically tracked and verified by [LootOps](https://lootops.me).*  
*Need help or want to report an issue? Visit [https://support.subhanh.com/](https://support.subhanh.com/).*`;
}

/**
 * Submits a new post to the target subreddit via Reddit OAuth API.
 */
export async function submitRedditPost(
  game: GameItem,
  config: RedditConfig,
  accessToken: string
): Promise<RedditSubmitResult> {
  const title = formatRedditTitle(game);
  const selftext = formatRedditSelfText(game);

  const params = new URLSearchParams();
  params.append('sr', config.subreddit);
  params.append('resubmit', 'true');
  params.append('title', title);

  if (config.postKind === 'link') {
    params.append('kind', 'link');
    params.append('url', game.storeUrl);
    // Reddit allows sending text with link posts in modern API
    if (selftext) {
      params.append('text', selftext);
    }
  } else {
    params.append('kind', 'self');
    params.append('text', selftext);
  }

  try {
    const res = await fetch('https://oauth.reddit.com/api/submit', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': config.userAgent,
      },
      body: params.toString(),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        title: game.title,
        store: game.storeName,
        success: false,
        error: `HTTP ${res.status}: ${errText}`,
      };
    }

    const json = await res.json();
    if (json.json?.errors?.length > 0) {
      const errMsgs = json.json.errors.map((e: any[]) => e[1] || e[0]).join(', ');
      return {
        title: game.title,
        store: game.storeName,
        success: false,
        error: errMsgs,
      };
    }

    const postData = json.json?.data || {};
    return {
      title: game.title,
      store: game.storeName,
      success: true,
      postUrl: postData.url,
      postId: postData.id || postData.name,
    };
  } catch (err: any) {
    return {
      title: game.title,
      store: game.storeName,
      success: false,
      error: err.message || 'Unknown network error',
    };
  }
}

/**
 * Dispatches active official free games to Reddit, preventing duplicates.
 */
export async function notifyOfficialFreeGamesToReddit(
  games: GameItem[],
  force = false
): Promise<{
  success: boolean;
  sentCount: number;
  postedTitles: string[];
  results: RedditSubmitResult[];
  error?: string;
}> {
  const config = getRedditConfig();
  if (!config) {
    return {
      success: false,
      sentCount: 0,
      postedTitles: [],
      results: [],
      error: 'Reddit bot credentials are not configured in environment variables.',
    };
  }

  loadNotifiedRedditKeys();

  const officialGames = games.filter(isOfficialFreeGame);
  const results: RedditSubmitResult[] = [];
  const postedTitles: string[] = [];

  let token: string;
  try {
    token = await getRedditAccessToken(config);
  } catch (e: any) {
    return {
      success: false,
      sentCount: 0,
      postedTitles: [],
      results: [],
      error: e.message,
    };
  }

  for (const game of officialGames) {
    const normTitle = game.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    const key = `${game.storeName}:${normTitle}:${game.promotionEnd || 'no-end'}`;

    if (!force && notifiedRedditKeys.has(key)) {
      continue;
    }

    const result = await submitRedditPost(game, config, token);
    results.push(result);

    if (result.success) {
      notifiedRedditKeys.add(key);
      postedTitles.push(game.title);
      saveNotifiedRedditKeys();
    }
  }

  return {
    success: true,
    sentCount: postedTitles.length,
    postedTitles,
    results,
  };
}

