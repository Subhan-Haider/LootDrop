# LootOps - Free PC Games & Best PC Deals

A fast, lightweight, and modern light-themed web application with green accents that tracks active **Epic Games Store** free games, verified **Steam giveaways**, **upcoming free promotions**, and the deepest **PC game deals** with historical lowest prices.

Built by **S. Tech Studio** with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Zod**. Engineered from the ground up to run on **$0/month free hosting** (Vercel, Netlify, or Cloudflare) with zero database, zero Redis, and zero background workers.

---

## 🧩 Official Browser Extensions

Never miss a free game again! LootOps automatically checks for free PC games on Epic Games and Steam and sends instant drop notifications directly to your desktop.

[![Chrome Web Store](https://img.shields.io/badge/Chrome_Web_Store-LootOps-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/fbapdcgkainjgpgmopmgofaiieamenmi?utm_source=item-share-cb)
[![Microsoft Edge](https://img.shields.io/badge/Microsoft_Edge-LootOps-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white)](https://microsoftedge.microsoft.com/addons/detail/lootops-epic-steam-gam/lfgnmjjplgmbkbcbinoioclbmjkbejoe)
[![Firefox Add-ons](https://img.shields.io/badge/Firefox_Add--ons-LootOps-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/en-US/firefox/addon/lootops-epic-steam-games/)

- 🌐 **Google Chrome**: [Add to Chrome (Official Web Store)](https://chromewebstore.google.com/detail/fbapdcgkainjgpgmopmgofaiieamenmi?utm_source=item-share-cb)
- 🌐 **Microsoft Edge**: [Get for Microsoft Edge (Edge Add-ons)](https://microsoftedge.microsoft.com/addons/detail/lootops-epic-steam-gam/lfgnmjjplgmbkbcbinoioclbmjkbejoe)
- 🌐 **Mozilla Firefox**: [Get for Firefox (Firefox Browser Add-ons)](https://addons.mozilla.org/en-US/firefox/addon/lootops-epic-steam-games/)

---

## 🎨 Visual Design System

- **Theme**: Light, clean, modern, and accessible.
- **Main Background**: `#F8FAF8`
- **Card Background**: `#FFFFFF`
- **Main Text**: `#17211B`
- **Secondary Text**: `#68736B`
- **Primary Green Accent**: `#22C55E` / `#15803D`
- **Light Green Badges**: `#DCFCE7` with `#166534` text
- **Borders**: `#E5EAE5`
- **Buttons**:
  - Primary: Green background (`#22C55E`) with readable text.
  - Secondary: White background with green border.
- **Typography**: Clean, readable sans-serif system font hierarchy.
- **Accessibility**: WCAG 2.2 AA compliant contrast, visible focus indicators, and semantic HTML.

---

##  The 3 Core Pages

### 1. Home Page (`/`)
- **Hero Section**:
  - Heading: *"Your Next Game Might Be Free."*
  - Subheading: *"Discover free games, limited-time giveaways, and incredible PC deals."*
  - Primary button: *"Explore Free Games"*
  - Secondary button: *"Find Best Deals"*
  - Interactive live search input.
- **Featured Free Game**: Highlighted active giveaway (e.g. Sker Ritual on Epic Games Store) with clean cover and claim button.
- **Free Games Right Now**: Active 100% off giveaways and verified free-to-play titles.
- **Best Deals Today**: Curated top-rated bargains ranked by deterministic deal scoring.
- **Biggest Discounts**: Deepest price drops (up to 90%+ off).
- **Ending Soon**: Promotions approaching their expiration date (< 48 hours).

### 2. Free Games Page (`/free-games`)
- **Category Filters**:
  - `Free to Keep`: Normally paid games currently available to claim permanently (Epic weekly freebies, Steam 100% off promos).
  - `Free to Play`: Top PC staples (Counter-Strike 2, Apex Legends, Destiny 2, Warframe, Path of Exile, PUBG, Once Human, etc.).
  - `Coming Soon`: Verified upcoming giveaways with start countdowns.
  - `Ending Soon`: Free promotions ending within 48 hours.
- **Store Filters**: Filter by Epic Games Store or Steam.
- **Live Expiration Countdowns**: Dynamic countdown badges that tick down in real-time.
- **Direct Official Store Links**: Direct links to official store claim pages.

### 3. All Deals Page (`/deals`)
- **Multi-Store PC Discounts**: Deals aggregated from authorized digital stores (Steam, Epic Games Store, GOG, GreenManGaming, Humble Store, Fanatical, Gamesplanet).
- **Dual Currency Switcher (USD / CAD)**: Interactive toggle in the navigation bar. Displays official Canadian pricing for Steam items (`cc=ca`) and accurate CAD conversion with clear currency indicators.
- **Verified Historical Lowest Price**: Shows `"Historical Lowest Price"` or `"Lowest ever: $X.XX"` using verified data from CheapShark's database. Never invents fake low prices.
- **Granular Filters**:
  - **Store**: All, Steam, Epic Games, GOG, GreenManGaming, Humble Store, Fanatical, etc.
  - **Price Tier**: Under $5, Under $10, Under $15, Under $20, Any.
  - **Discount Tier**: 50%+ Off, 70%+ Off, 80%+ Off, 90%+ Off.
  - **Deals Ending Soon**: Toggle for deals expiring in under 48 hours.
- **Sorting Options**:
  - **Best Value**: Ranked by deterministic deal rating score.
  - **Biggest Discount**: Sorted by savings percentage descending.
  - **Lowest Price**: Sorted by price ascending.
  - **Ending Soon**: Sorted by remaining time.
- **Pagination**: Built-in "Load More" pagination without full-page reloads.

---

##  Lightweight Server & Caching Architecture

### How It Keeps Hosting Completely Free ($0/mo)

1. **In-Memory Server-Side Caching (15-Minute TTL)**:
   - When a visitor visits the site, the backend serves data from memory in **< 10ms**.
   - External APIs are queried at most **once every 15 minutes** (96 requests per day total across all visitors).
   - Subsequent visitors do not trigger outbound API calls.
2. **Zero Database / Zero Redis**:
   - Eliminates database hosting costs, connection limits, and latency overhead.
3. **No Permanently Running Servers**:
   - Designed to run as serverless functions on **Vercel Hobby Tier (100% Free)**.
4. **Native Lazy-Loaded Images**:
   - Game box art and banner covers are lazy-loaded directly from official CDNs (Steam Akamai/Fastly CDN, Epic Games CDN), bypassing Vercel Image Optimization quotas.
5. **Fault Tolerance & Deduplication**:
   - If an external API experiences a temporary timeout, the server serves the cached snapshot or falls back gracefully without breaking the site.
   - Games listed across multiple sources are normalized and deduplicated by title and Steam App ID.

---

## 📡 Automatic Data Sources

The server integrates directly with the following official public endpoints:

- **Epic Games Store Free Games & Promotions**:  
  [`https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions`](https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions)  
  *Collects: Active 100% off giveaways, upcoming promotional offers, start/end dates, store slugs, and cover art.*

- **Steam Featured Categories**:  
  [`https://store.steampowered.com/api/featuredcategories`](https://store.steampowered.com/api/featuredcategories)  
  *Collects: Featured specials, official USD (`cc=us`) & CAD (`cc=ca`) pricing, discount expiration timestamps.*

- **Steam Discounted Games Search**:  
  [`https://store.steampowered.com/search/results/?category1=998&specials=1&json=1`](https://store.steampowered.com/search/results/?category1=998&specials=1&json=1)  
  *Collects: Steam specials catalog and logos.*

- **CheapShark Game Deals & Stores**:  
  [`https://www.cheapshark.com/api/1.0/deals`](https://www.cheapshark.com/api/1.0/deals) & [`https://www.cheapshark.com/api/1.0/stores`](https://www.cheapshark.com/api/1.0/stores)  
  *Collects: Multi-store PC deals, savings %, deal ratings, Metacritic scores, and verified historical lowest prices (`/api/1.0/games?id=...`).*

---

## 🏷️ Deal Ranking & Game Classification

- **Free to Keep**: Normally paid games currently $0.00 to claim permanently on Epic or Steam.
- **Free to Play**: Verified permanent free-to-play PC staples.
- **Coming Soon**: Scheduled future giveaways with official start timestamps.
- **On Sale**: Paid PC games currently on discount.
- **Ending Soon**: Promotions and freebies expiring in under 48 hours.
- **Deterministic Deal Score (0-100)**:
  - Base giveaway: 100
  - Verified all-time historical low: +30
  - Discount >= 75%: +25
  - Discount 50-74%: +15
  - Ends within 48 hours: +10
- **Canadian Pricing (CAD)**: Supports verified Canadian prices for Steam items and live estimated conversion with clear currency indicators.

---

## 🧪 Testing Suite

Automated unit tests with **Vitest**:
```bash
npm test
```
Covers:
- Price formatting & safe null handling (never turns missing prices to zero automatically).
- Dual currency conversion (USD / CAD).
- Discount calculations with rounding.
- Promotion expiration date validation & urgency flags.
- Deterministic deal scoring (clamping 0-100, historical low bonuses).
- Game deduplication and store offer isolation.

---

## 🚀 Installation & Running Locally

### Prerequisites
- Node.js 18.18+ or 20+ (tested on Node v24)
- npm, yarn, or pnpm

### 1. Clone or Open the Repository
```bash
cd c:/Users/your-path
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Run Unit Tests
```bash
npm test
```

### 5. Build and Run Production Server
```bash
npm run build
npm run start
```

### 6. Run the Automated Reddit Bot
Automatically scans for verified 100% free PC games (Epic Games & Steam) and posts them to your target subreddit:
```bash
npm run reddit:bot
```
*(Can also be triggered via endpoint: `GET /api/notify-reddit` or `GET /api/notify-reddit?force=true`)*

---

## 🌐 Deployment Instructions (Vercel)

1. Push this repository to GitHub or GitLab.
2. Sign in to [Vercel](https://vercel.com/) with your GitHub account.
3. Click **"Add New..."** -> **"Project"** and select this repository.
4. Framework Preset will automatically detect **Next.js**.
5. Click **"Deploy"**.
6. Your website will be live on a `*.vercel.app` domain with free SSL in less than 2 minutes!

### Hosting Limits & Cost Transparency
- **Vercel Hobby Tier**: 100 GB bandwidth/month, 1,000,000 Edge/Serverless function executions/month.
- **Estimated Cost**: **$0.00 / month**.
- With our 15-minute caching and CDN-direct image delivery, 1,000,000 visitors will consume well under 1% of Vercel's free limits.

---

## 📁 Project Structure

```
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── games/route.ts       # All aggregated & deduplicated games
│   │   │   ├── free-games/route.ts  # Free-to-keep, free-to-play, upcoming
│   │   │   └── deals/route.ts       # Paid deals with store, price & discount filters
│   │   ├── deals/page.tsx           # Page 3: All Deals with filters, sorting & load more
│   │   ├── free-games/page.tsx      # Page 2: Free Games, upcoming & free-to-play
│   │   ├── globals.css              # Light theme design tokens (#F8FAF8, #22C55E)
│   │   ├── layout.tsx               # Root layout & CurrencyProvider
│   │   ├── page.tsx                 # Page 1: Home page (Hero, Featured, Deals)
│   │   ├── robots.ts                # Robots.txt generator
│   │   └── sitemap.ts               # Dynamic XML sitemap generator
│   ├── components/
│   │   ├── EmptyState.tsx           # Empty state with reset actions
│   │   ├── ErrorMessage.tsx         # Error banner with retry trigger
│   │   ├── FilterPanel.tsx          # Store, price, discount & sorting controls
│   │   ├── Footer.tsx               # Compact footer with disclaimer
│   │   ├── GameCard.tsx             # Balanced card with cover, prices & store links
│   │   ├── GameGrid.tsx             # Responsive 4-column card grid
│   │   ├── Header.tsx               # Header with brand, nav links & currency toggle
│   │   ├── LoadingSkeleton.tsx      # Skeleton placeholders
│   │   ├── PriceDisplay.tsx         # Safe price formatter with USD/CAD support
│   │   ├── SearchBar.tsx            # Debounced search bar with clear button
│   │   └── StatusBadge.tsx          # Free to Keep, Coming Soon, Sale badges
│   ├── lib/
│   │   ├── context/
│   │   │   └── CurrencyContext.tsx  # USD / CAD currency toggle & persistence
│   │   ├── hooks/
│   │   │   └── useGamesData.ts      # Client hook for fetching & refreshing
│   │   ├── providers/
│   │   │   ├── cheapshark.ts        # CheapShark API with historical lows
│   │   │   ├── epic.ts              # Epic Games Store promotions parser
│   │   │   └── steam.ts             # Steam specials, CAD pricing & free-to-play
│   │   ├── cache.ts                 # In-memory 15-minute TTL cache
│   │   ├── deduplicate.ts           # Deduplication engine
│   │   ├── format.ts                # Price, date & discount formatting
│   │   ├── normalize.ts             # Data normalization & stats calculator
│   │   ├── scoring.ts               # Deterministic deal scoring (0-100)
│   │   └── validation.ts            # Zod validation schemas
│   └── types/
│       ├── game.ts                  # Common GameItem & filter definitions
│       └── provider.ts              # Raw provider types
├── tests/
│   ├── deduplicate.test.ts          # Deduplication unit tests
│   ├── format.test.ts               # Format & calculation unit tests
│   └── scoring.test.ts              # Deal scoring unit tests
├── .env.example                     # Environment template
├── next.config.ts                   # Next.js configuration
├── package.json                     # Dependencies, vitest & scripts
├── tsconfig.json                    # TypeScript configuration
└── vitest.config.mjs                # Vitest test runner configuration
```

---

## 🔒 Reliability & Security
- **Official Store Redirection**: All buttons link directly to authorized store pages (`https://store.epicgames.com/`, `https://store.steampowered.com/`, etc.).
- **Server-Side API Handling**: All third-party endpoints and headers are managed strictly on the serverless backend.
- **Real-Time Data Timestamp**: Clear indicator shows when the data was last fetched, with a manual refresh button.
- **Fail-Safe Operation**: If any upstream source fails or is throttled, the site gracefully falls back to cached data without throwing user-facing errors.
