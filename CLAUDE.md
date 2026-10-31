# LootOps — Project Guidelines for Claude Code

## Overview
LootOps is a high-performance web platform that tracks 100% off limited-time free-to-keep PC games (Epic Games Store and Steam) and verified PC game deals with historical lowest pricing.

- **Stack**: Next.js 16 (App Router + Turbopack), TypeScript, Tailwind CSS, Zod, Vitest.
- **Hosting**: Zero-database, zero-worker static/SSR edge deployment on Vercel/Netlify.
- **Branding**: Built by S. Tech Studio | Contact: `hello@subhanh.com`.

## Commands
- **Dev Server**: `npm run dev` (runs on http://localhost:3000)
- **Run Tests**: `npm test` (Vitest test suite)
- **Production Build**: `npm run build` (Next.js Turbopack build)
- **Lint**: `npm run lint`

## Project Architecture
- `src/app/`: Next.js App Router
  - `/`, `/free-games`, `/deals`, `/about`, `/privacy`
  - `/api/games`, `/api/free-games`, `/api/deals`: Data aggregation endpoints
  - `/api/notify-discord`: Discord webhook notifications for new verified giveaways
- `src/lib/`:
  - `providers/`: `steam.ts`, `epic.ts`, `cheapshark.ts`
  - `cache.ts`: In-memory 5-minute TTL caching
  - `discord.ts`: Discord webhook embed formatter and delivery
  - `deduplicate.ts`: Cross-store giveaway deduplication
  - `validation.ts`: Zod schema validation
- `src/components/`: Modular React components (`Header`, `Footer`, `GameCard`, `PriceDisplay`, etc.)
- `Chrome extension/`: Standalone Chrome Extension Manifest V3 (`popup.html`, `popup.css`, `popup.js`, `service_worker.js`)
- `tests/`: Vitest test suites (maintain 100% pass rate before committing changes)

## Core Business Rules
1. **Official Giveaways Only**: Only 100% off limited-time promotions from official stores (Epic Games Store & Steam).
2. **Strict Steam Filtering**: Steam giveaways must have a base retail price (`initial > 0`) and 100% discount. Exclude permanently free / F2P DLCs and ended deals.
3. **No Fake Discounts**: Deal prices and historical lowest figures must be validated via CheapShark; never invent arbitrary sale percentages.
4. **Discord Webhooks**: Use clean, minimalist embeds without clutter, pointing to `hello@subhanh.com` and credited to `S. Tech Studio`.

