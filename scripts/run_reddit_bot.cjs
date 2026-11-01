/**
 * LootOps Reddit Bot CLI Runner
 * Runs automated checks and posts new verified 100% free PC games to Reddit.
 * Usage: node scripts/run_reddit_bot.cjs [--force]
 */

const fs = require('fs');
const path = require('path');

// Load environment variables from .env.local if present
const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

async function run() {
  const isForce = process.argv.includes('--force');
  console.log(`[LootOps Reddit Bot] Starting run... (force=${isForce})`);

  // Target local server if live, otherwise try cloud endpoint
  const baseUrls = ['http://localhost:3000', 'https://lootops.me'];
  let handled = false;

  for (const base of baseUrls) {
    try {
      const endpoint = `${base}/api/notify-reddit${isForce ? '?force=true' : ''}`;
      console.log(`[LootOps Reddit Bot] Connecting to: ${endpoint}`);
      const res = await fetch(endpoint);
      const data = await res.json();

      if (res.ok) {
        console.log('--- Reddit Bot Dispatch Success ---');
        console.log(`Subreddit: r/${data.subreddit}`);
        console.log(`Official Free Games Found: ${data.officialFreeGamesFound}`);
        console.log(`New Posts Created: ${data.newPostsCreated}`);
        if (data.postedTitles && data.postedTitles.length > 0) {
          console.log(`Posted Titles: ${data.postedTitles.join(', ')}`);
        }
        handled = true;
        break;
      } else {
        console.warn(`[LootOps Reddit Bot] ${base} returned status ${res.status}:`, data.error || data);
      }
    } catch (e) {
      // Endpoint unreachable, try next
    }
  }

  if (!handled) {
    console.error('[LootOps Reddit Bot] Could not reach Next.js API endpoint. Make sure the server is running (npm run dev) or configure REDDIT_* variables in .env.local.');
  }
}

run();

