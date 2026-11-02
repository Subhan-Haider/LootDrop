const fs = require('fs');
const path = require('path');

async function main() {
  const tokenData = JSON.parse(fs.readFileSync('C:/Users/setup/.devvit/token', 'utf8'));
  const inner = JSON.parse(Buffer.from(tokenData.token, 'base64').toString('utf8'));
  const accessToken = inner.accessToken;

  console.log('[Post All] Fetching active free games from local API...');
  const res = await fetch('http://localhost:3000/api/free-games');
  const data = await res.json();
  const items = (data.items || []).filter(g => g.discountPercent === 100);

  console.log(`[Post All] Found ${items.length} 100% free games. Starting clean posts...`);

  const posted = [];

  for (const game of items.slice(0, 10)) {
    const store = game.storeName === 'Epic Games Store' ? 'Epic Games' : (game.storeName || 'PC');
    const origPrice = game.originalPrice && game.originalPrice > 0 ? `$${game.originalPrice.toFixed(2)}` : 'Free';
    const title = `[${store}] ${game.title} (${origPrice} -> FREE / 100% OFF)`;
    const url = game.storeUrl;

    console.log(`[Posting] ${title}`);

    const params = new URLSearchParams({
      sr: 'lootops_bot_dev',
      kind: 'link',
      resubmit: 'true',
      title: title,
      url: url,
    });

    try {
      const postRes = await fetch('https://oauth.reddit.com/api/submit', {
        method: 'POST',
        headers: {
          'Authorization': 'bearer ' + accessToken,
          'User-Agent': 'lootops-bot/0.0.1 by Gloomy_Worker_5363',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      const result = await postRes.json();
      if (result.success) {
        posted.push(game.title);
        console.log(`  -> Successfully posted: ${game.title}`);
      } else {
        console.warn(`  -> Warning/Response for ${game.title}:`, JSON.stringify(result));
      }
    } catch (err) {
      console.error(`  -> Failed for ${game.title}:`, err.message);
    }

    // Wait 2.5s between posts to be nice to Reddit rate limiter
    await new Promise(r => setTimeout(r, 2500));
  }

  console.log(`\n[Post All Complete] Successfully posted ${posted.length} deals to r/lootops_bot_dev!`);
}

main().catch(console.error);

