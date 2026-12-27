# LootOps giveaway alerts

The moderator-installed app reads https://www.lootops.me/api/free-games?category=free-to-keep on moderator request and every ten minutes. It sends no Reddit user data to LootOps. It needs www.lootops.me approved for outbound HTTPS to receive game titles, store links, prices and deadlines.

The first successful sync records existing eligible offers without posting. Each subsequent check posts at most one new Steam or Epic giveaway. Redis stores offer IDs and bot post IDs with deadlines for removal after expiration. Disable any other automated poster for the same subreddit before enabling this app.
