<p align="center">
  <img src="public/icon-192.png" alt="LootOps logo" width="84">
</p>

<h1 align="center">LootOps</h1>

<p align="center">Find free PC games, track deals, and get giveaway alerts in Discord.</p>

<p align="center">
  <a href="https://www.lootops.me">Live site</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="DEPLOY.md">Deploy</a>
</p>

## What LootOps does

- Tracks free-to-keep offers, free-to-play games, and upcoming giveaways on Steam and Epic Games Store.
- Aggregates PC game deals with filters for store, price, discount, and expiration. Shows historical lows when available and supports USD and CAD.
- Sends free-game notifications through Discord webhooks and browser extensions.

## Screenshots

### Home

[![LootOps home page with a featured giveaway and links to free games and deals](docs/screenshots/home.webp)](docs/screenshots/home.webp)

### Browse and subscribe

| Free games · `/free-games` | All deals · `/deals` |
| --- | --- |
| [![Free games page with giveaway categories and store filters](docs/screenshots/free-games.webp)](docs/screenshots/free-games.webp) | [![All deals page with store, price, and discount filters](docs/screenshots/deals.webp)](docs/screenshots/deals.webp) |

| Discord Alerts · `/discord-alerts` | Best free PC games · `/best-free-pc-games` |
| --- | --- |
| [![Discord webhook subscription form beside a sample alert](docs/screenshots/discord-alerts.webp)](docs/screenshots/discord-alerts.webp) | [![Best free PC games guide](docs/screenshots/best-free-pc-games.webp)](docs/screenshots/best-free-pc-games.webp) |

| Free Steam games · `/free-steam-games` | About · `/about` |
| --- | --- |
| [![Free Steam games guide](docs/screenshots/free-steam-games.webp)](docs/screenshots/free-steam-games.webp) | [![About LootOps page](docs/screenshots/about.webp)](docs/screenshots/about.webp) |

| Privacy policy · `/privacy` | Page not found |
| --- | --- |
| [![LootOps privacy policy](docs/screenshots/privacy.webp)](docs/screenshots/privacy.webp) | [![LootOps custom page-not-found screen](docs/screenshots/not-found.webp)](docs/screenshots/not-found.webp) |

### Webhook admin

The standalone admin app uses existing LootOps Storage admin accounts. The dashboard below uses demo data.

[![Admin dashboard showing demo webhook subscriptions and profile settings](docs/screenshots/admin-dashboard.webp)](docs/screenshots/admin-dashboard.webp)

| Admin sign-in | Password recovery |
| --- | --- |
| [![LootOps Admin sign-in form](docs/screenshots/admin-login.webp)](docs/screenshots/admin-login.webp) | [![LootOps Admin password recovery form](docs/screenshots/admin-recovery.webp)](docs/screenshots/admin-recovery.webp) |

## Run locally

Use Node.js 22.9 or newer and npm. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For optional notification settings, copy [`.env.example`](.env.example) to `.env.local` and fill in the values you use.

### Discord alerts and admin

Visitors can subscribe at `/discord-alerts` with a Discord webhook URL. The same URL lets them unsubscribe. For server-configured destinations, set `DISCORD_WEBHOOK_URL` for free-game alerts or `ADMIN_DISCORD_WEBHOOK_URL` for visitor alerts. Each accepts comma-separated URLs.

The main server checks for new giveaways every five minutes. Use a writable, persistent `data/` directory for Discord subscriptions and delivery history. Follow the [deployment guide](DEPLOY.md) for production setup.

The admin app runs separately and manages free-game subscriptions. Set up the private bridge key and admin origin using the [admin setup guide](admin/README.md), then run:

```sh
npm --prefix admin start
```

The local admin sign-in page is at [localhost:3100](http://localhost:3100/login).

### Tests and production build

```sh
npm test
npm --prefix admin test
npm run build
npm start
```

## Browser extensions

Get desktop free-game notifications with the official LootOps extensions.

[Chrome Web Store](https://chromewebstore.google.com/detail/fbapdcgkainjgpgmopmgofaiieamenmi) · [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/lootops-epic-steam-gam/lfgnmjjplgmbkbcbinoioclbmjkbejoe) · [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/lootops-epic-steam-games/)

## Project structure

| Location | Purpose |
| --- | --- |
| [`src/app/`](src/app/) | Next.js pages and API routes |
| [`src/components/`](src/components/) | Site layout, game cards, filters, and subscription form |
| [`src/lib/`](src/lib/) | Steam, Epic, and CheapShark data, deal ranking, caching, and notifications |
| [`admin/`](admin/) | Standalone webhook management app |
| [`lootops-bot/`](lootops-bot/) | Devvit app for Reddit |
| [`rust-engine/`](rust-engine/) | Rust deal engine |
| [`tests/`](tests/) | Main site Vitest suite |

The public site uses Next.js App Router, TypeScript, Tailwind CSS, and Zod. Built by S. Tech Studio.
