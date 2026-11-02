const fs = require('fs');

async function main() {
  const tokenData = JSON.parse(fs.readFileSync('C:/Users/setup/.devvit/token', 'utf8'));
  const inner = JSON.parse(Buffer.from(tokenData.token, 'base64').toString('utf8'));
  const accessToken = inner.accessToken;

  const res = await fetch('http://localhost:3000/api/free-games');
  const data = await res.json();
  const items = (data.items || []).filter(g => g.discountPercent === 100 && g.imageUrl);

  console.log(`Found ${items.length} games with images. Posting top 5 with full image banners...`);

  for (const game of items.slice(0, 5)) {
    const store = game.storeName === 'Epic Games Store' ? 'Epic Games' : (game.storeName || 'PC');
    const origPrice = game.originalPrice && game.originalPrice > 0 ? `$${game.originalPrice.toFixed(2)}` : 'Free';
    const title = `[${store}] ${game.title} (${origPrice} -> FREE / 100% OFF)`;
    const imgUrl = game.imageUrl;
    const claimUrl = game.storeUrl;

    const params = new URLSearchParams({
      sr: 'lootops_bot_dev',
      kind: 'link',
      resubmit: 'true',
      title: title,
      url: imgUrl,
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
      const redirect = result.jquery?.find(x => x[1] === 10)?.[3]?.[0];
      const match = redirect ? redirect.match(/comments\/([a-z0-9]+)/) : null;

      if (match) {
        const thingId = 't3_' + match[1];
        const commentText = `### 🎮 [Claim ${game.title} on ${store}](${claimUrl})\n\n- **Deal**: FREE (100% OFF - Keep Forever)\n- **Original Price**: ${origPrice}\n- **Direct Link**: ${claimUrl}\n\n---\n*Alert by [LootOps](https://lootops.me) | [Support](https://support.subhanh.com/)*`;

        await fetch('https://oauth.reddit.com/api/comment', {
          method: 'POST',
          headers: {
            'Authorization': 'bearer ' + accessToken,
            'User-Agent': 'lootops-bot/0.0.1 by Gloomy_Worker_5363',
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({ thing_id: thingId, text: commentText }).toString(),
        });

        console.log(`✓ Posted with big image banner + claim link: ${game.title} (${redirect})`);
      } else {
        console.log(`Failed for ${game.title}:`, JSON.stringify(result));
      }
    } catch (err) {
      console.error(`Error for ${game.title}:`, err.message);
    }

    await new Promise(r => setTimeout(r, 2000));
  }
}

main().catch(console.error);

