const fs = require('fs');

async function main() {
  const tokenData = JSON.parse(fs.readFileSync('C:/Users/setup/.devvit/token', 'utf8'));
  const inner = JSON.parse(Buffer.from(tokenData.token, 'base64').toString('utf8'));
  const accessToken = inner.accessToken;

  const deals = [
    {
      id: 't3_1xlkn7r',
      title: 'MAFIA HOTEL',
      store: 'Epic Games',
      url: 'https://store.epicgames.com/p/mafia-hotel-eaea4c',
      price: '$1.99',
    },
    {
      id: 't3_1xlkmxx',
      title: 'GetHigh.EXE',
      store: 'Epic Games',
      url: 'https://store.epicgames.com/p/gethighexe-c83d1f',
      price: '$1.99',
    },
  ];

  for (const d of deals) {
    const text = `### 🎮 [Claim ${d.title} on ${d.store}](${d.url})\n\n- **Original Price**: ~~${d.price}~~ FREE (100% OFF)\n- **Direct Link**: ${d.url}\n\n---\n*Verified 100% Free PC Game Alert from [LootOps](https://lootops.me)*\n*Support: https://support.subhanh.com/*`;

    await fetch('https://oauth.reddit.com/api/comment', {
      method: 'POST',
      headers: {
        'Authorization': 'bearer ' + accessToken,
        'User-Agent': 'lootops-bot/0.0.1 by Gloomy_Worker_5363',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ thing_id: d.id, text }).toString(),
    });
    console.log(`Added comment to ${d.title} (${d.id})`);
    await new Promise(r => setTimeout(r, 1000));
  }
}

main().catch(console.error);

