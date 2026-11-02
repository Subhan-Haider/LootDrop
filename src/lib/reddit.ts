import fs from 'fs';
import path from 'path';
import { GameItem } from '@/types/game';
import { isOfficialFreeGame } from '@/lib/discord';

const TRACKER_FILE = path.join(process.cwd(), 'data', 'notified_reddit.json');
const ACTIVE_POSTS_FILE = path.join(process.cwd(), 'data', 'active_reddit_posts.json');

export interface ActiveRedditPost {
  id: string;
  title: string;
  postId: string;
  postUrl?: string;
  expiresAt: string | null;
  postedAt: string;
  store: string;
}

export interface RedditConfig {
  clientId?: string;
  clientSecret?: string;
  username: string;
  password?: string;
  refreshToken?: string;
  accessToken?: string;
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

export function loadActiveRedditPosts(): ActiveRedditPost[] {
  try {
    if (fs.existsSync(ACTIVE_POSTS_FILE)) {
      const content = fs.readFileSync(ACTIVE_POSTS_FILE, 'utf-8');
      const array = JSON.parse(content);
      if (Array.isArray(array)) {
        return array;
      }
    }
  } catch (err) {
    console.warn('[Reddit Bot] Could not read active posts file:', err);
  }
  return [];
}

export function saveActiveRedditPosts(posts: ActiveRedditPost[]): void {
  try {
    const dir = path.dirname(ACTIVE_POSTS_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(ACTIVE_POSTS_FILE, JSON.stringify(posts, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Reddit Bot] Could not write active posts file:', err);
  }
}

export function recordActiveRedditPost(post: ActiveRedditPost): void {
  const existing = loadActiveRedditPosts();
  const filtered = existing.filter(p => p.id !== post.id && p.postId !== post.postId);
  filtered.push(post);
  saveActiveRedditPosts(filtered);
}

/**
 * Deletes a Reddit post by ID (e.g. "t3_xxxx" or "xxxx") using Reddit's OAuth API.
 */
export async function deleteRedditPost(
  postId: string,
  config: RedditConfig,
  accessToken: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const thingId = postId.startsWith('t3_') ? postId : `t3_${postId}`;
    const params = new URLSearchParams({ id: thingId });

    const res = await fetch('https://oauth.reddit.com/api/del', {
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
      return { success: false, error: `HTTP ${res.status}: ${errText}` };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Unknown network error during deletion' };
  }
}

/**
 * Sweeps all active tracked Reddit posts and deletes any whose giveaway promotion has expired.
 */
export async function deleteExpiredRedditPosts(
  config?: RedditConfig | null,
  now: Date = new Date()
): Promise<{
  deletedCount: number;
  deletedTitles: string[];
  remainingCount: number;
  errors: string[];
}> {
  const cfg = config || getRedditConfig();
  if (!cfg) {
    return { deletedCount: 0, deletedTitles: [], remainingCount: 0, errors: ['Reddit not configured'] };
  }

  const posts = loadActiveRedditPosts();
  if (posts.length === 0) {
    return { deletedCount: 0, deletedTitles: [], remainingCount: 0, errors: [] };
  }

  let token: string;
  try {
    token = await getRedditAccessToken(cfg);
  } catch (e: any) {
    return { deletedCount: 0, deletedTitles: [], remainingCount: posts.length, errors: [e.message] };
  }

  const currentTime = now.getTime();
  const keptPosts: ActiveRedditPost[] = [];
  const deletedTitles: string[] = [];
  const errors: string[] = [];

  for (const post of posts) {
    if (!post.expiresAt || !post.postId) {
      keptPosts.push(post);
      continue;
    }

    const expiryTime = new Date(post.expiresAt).getTime();
    if (Number.isNaN(expiryTime) || expiryTime > currentTime) {
      keptPosts.push(post);
      continue;
    }

    // Post is expired! Delete it from Reddit
    const result = await deleteRedditPost(post.postId, cfg, token);
    if (result.success) {
      deletedTitles.push(post.title);
      console.log(`[Reddit Bot] Auto-deleted expired game post: "${post.title}" (${post.postId})`);
    } else {
      errors.push(`Failed to delete "${post.title}" (${post.postId}): ${result.error}`);
      keptPosts.push(post); // keep to retry
    }
  }

  saveActiveRedditPosts(keptPosts);

  return {
    deletedCount: deletedTitles.length,
    deletedTitles,
    remainingCount: keptPosts.length,
    errors,
  };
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

  // Check for Devvit CLI authenticated token fallback (outside test suite)
  let devvitToken: string | undefined = process.env.REDDIT_ACCESS_TOKEN?.trim();
  if (!devvitToken && process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
    try {
      const devvitTokenPath = path.join(process.env.USERPROFILE || process.env.HOME || '', '.devvit', 'token');
      if (fs.existsSync(devvitTokenPath)) {
        const raw = JSON.parse(fs.readFileSync(devvitTokenPath, 'utf-8'));
        const decoded = JSON.parse(Buffer.from(raw.token, 'base64').toString('utf-8'));
        if (decoded?.accessToken) {
          devvitToken = decoded.accessToken;
        }
      }
    } catch {
      // ignore
    }
  }

  if (devvitToken) {
    return {
      username: username || 'Gloomy_Worker_5363',
      accessToken: devvitToken,
      subreddit: (process.env.REDDIT_SUBREDDIT?.trim() || 'lootops_bot_dev').replace(/^r\//i, ''),
      userAgent,
      postKind,
    };
  }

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
  if (config.accessToken) {
    return config.accessToken;
  }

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
  const store = game.storeName === 'Epic Games Store' ? 'Epic Games' : game.storeName;
  const origPrice =
    game.originalPrice && game.originalPrice > 0
      ? `$${game.originalPrice.toFixed(2)}`
      : 'Free';

  return `### 🎮 [Claim ${game.title} on ${store}](${game.storeUrl})

- **Original Price**: ${origPrice} FREE (100% OFF)
- **Direct Link**: ${game.storeUrl}

---

*Verified 100% Free PC Game Alert from [LootOps](https://lootops.me) Support: https://support.subhanh.com/*`;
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
  params.append('api_type', 'json');
  params.append('sr', config.subreddit);
  params.append('resubmit', 'true');
  params.append('title', title);

  const postUrl = game.imageUrl || game.storeUrl;
  if (config.postKind === 'link') {
    params.append('kind', 'link');
    params.append('url', postUrl);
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
    const thingId = postData.id || postData.name;
    if (thingId && config.postKind === 'link' && selftext) {
      try {
        await fetch('https://oauth.reddit.com/api/comment', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': config.userAgent,
          },
          body: new URLSearchParams({
            thing_id: thingId.startsWith('t3_') ? thingId : `t3_${thingId}`,
            text: selftext,
          }).toString(),
        });
      } catch {
        // comment is supplementary
      }
    }

    return {
      title: game.title,
      store: game.storeName,
      success: true,
      postUrl: postData.url,
      postId: thingId,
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
  deletedCount: number;
  deletedTitles: string[];
  results: RedditSubmitResult[];
  error?: string;
}> {
  const config = getRedditConfig();
  if (!config) {
    return {
      success: false,
      sentCount: 0,
      postedTitles: [],
      deletedCount: 0,
      deletedTitles: [],
      results: [],
      error: 'Reddit bot credentials are not configured in environment variables.',
    };
  }

  loadNotifiedRedditKeys();

  // First sweep and remove any active Reddit posts whose games have expired
  const cleanup = await deleteExpiredRedditPosts(config);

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
      deletedCount: cleanup.deletedCount,
      deletedTitles: cleanup.deletedTitles,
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

      if (result.postId) {
        recordActiveRedditPost({
          id: key,
          title: game.title,
          postId: result.postId,
          postUrl: result.postUrl,
          expiresAt: game.promotionEnd || null,
          postedAt: new Date().toISOString(),
          store: game.storeName,
        });
      }
    }
  }

  return {
    success: true,
    sentCount: postedTitles.length,
    postedTitles,
    deletedCount: cleanup.deletedCount,
    deletedTitles: cleanup.deletedTitles,
    results,
  };
}

