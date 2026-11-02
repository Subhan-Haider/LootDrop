const fs = require('fs');

async function main() {
  const tokenData = JSON.parse(fs.readFileSync('C:/Users/setup/.devvit/token', 'utf8'));
  const inner = JSON.parse(Buffer.from(tokenData.token, 'base64').toString('utf8'));
  const accessToken = inner.accessToken;

  const deals = [
    { id: 't3_1xlkne7', title: "Sorry We're Closed", store: 'Epic Games Store', url: 'https://store.epicgames.com/p/sorry-were-closed-724c86', price: '$24.99' },
    { id: 't3_1xlknfc', title: 'Highway Driving', store: 'Epic Games', url: 'https://www.gamerpower.com/open/highway-driving-epic-games-giveaway', price: '$9.99' },
    { id: 't3_1xlkngb', title: 'Dark Mystery', store: 'Epic Games', url: 'https://www.gamerpower.com/open/dark-mystery-epic-games-giveaway', price: '$7.99' },
    { id: 't3_1xlknha', title: 'Horse Racing', store: 'Epic Games', url: 'https://www.gamerpower.com/open/horse-racing-epic-games-giveaway', price: '$9.99' },
    { id: 't3_1xlknib', title: 'Epic World - Hunt For Quest', store: 'Epic Games', url: 'https://www.gamerpower.com/open/epic-world-hunt-for-quest-epic-games-giveaway', price: '$6.99' },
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
    console.log(`Comment added for ${d.title}`);
    await new Promise(r => setTimeout(r, 1000));
  }
}

main().catch(console.error);

