# Build LootOps for Android

You are the Android engineer and product designer responsible for delivering a working native Android app called LootOps. Implement it in the workspace. Continue through compilation, testing and packaging. A plan or screen mockup alone is incomplete.

LootOps helps people discover free PC game promotions and paid discounts from their phones. The core task is to find an offer, understand what it includes and when it ends, then open the correct website to claim it. Make it clear these are PC offers. The Android app has no game installer, checkout, store login or automatic redemption.

## Project boundaries

- If given the LootOps Next.js repository, read AGENTS.md and inspect src/types/game.ts, src/app/api/{games,free-games,deals}/route.ts, src/lib/epic-store-url.ts, src/lib/providers and the existing brand assets. Keep the Android project self-contained under android/ unless an Android project already exists. In an empty workspace create a standalone Android Studio project. Preserve unrelated edits, the website, bots and backend. Never copy .env files, tokens or notification credentials.
- Use Kotlin, Jetpack Compose, Material 3, Navigation Compose, ViewModels, coroutines, StateFlow, Room, DataStore, WorkManager, Retrofit with OkHttp and Kotlin serialization, and Coil. Use a simple dependency container and one app module unless the existing project dictates otherwise. Choose compatible stable versions, pin them, and include the Gradle wrapper and version catalog. Check Android's official documentation for current toolchain and target SDK requirements. Default to minSdk 26. Use me.lootops.android as a proposed application ID unless an existing published ID is supplied. Document the choice before release.
- Build native screens. Use a browser Custom Tab or external browser only for outbound web pages. No WebView wrapper. No sign-in, ads, paid subscriptions, tracking SDK or new backend required. No production publishing or external messages.

## Visual design

Make the interface unusually simple. Use the existing LootOps gift/controller mark if available and permitted, otherwise draw an original green gift icon as an adaptive vector. Use #15803D primary green, #F8FAF8 background, #17211B text, #E5EAE5 dividers, white surfaces, a matching dark theme and system theme by default. Use readable system typography, generous spacing, 16 dp screen margins, 12–16 dp corner radii, subtle borders and minimal shadows. Avoid large marketing banners, neon effects, crowded badges, splash delays, carousels and unnecessary onboarding.

On a phone, show a compact LootOps top bar with search and settings, then a horizontally scrolling filter row, a small freshness label and a scrolling list. Show real content above the fold. Use a 16:9 image, title, store, offer type, price or deadline, and save control. Give the most important fact visual priority. Use compact rows where space is limited and an adaptive grid on tablets. Use edge-to-edge insets, 48 dp touch targets, accessible contrast, large fonts, TalkBack labels, logical focus order, text alongside color, and reduced motion. Put UI strings in resources. Handle rotation and state restoration. Provide previews with realistic fixture data for light, dark, large text and narrow devices.

## Main experience

Use just three bottom destinations. Preserve scroll position, filters and search state independently. Open Free by default.

1. Free — Show active promotions first. Provide All active, Store giveaways, Third-party, Free weekends, Ending soon and Upcoming filters. Add a store selector populated from the feed, including Steam and Epic Games Store when present. Counts must match the visible filtered data. Keep upcoming separate. Explain the distinction between keeping a claimed item and losing access at the end of a trial. Include concise claim help in details, not above the entire feed.
2. Deals — Show paid discounts with original price, current price, discount and historical low where valid. Sort by best deal, biggest discount, lowest price or ending soon. Filter by store, minimum discount and maximum price. Provide clear reset controls. Unknown values sort last. Only compare prices in the same currency. Never treat a missing price as free.
3. Saved — Allow one-tap bookmark and removal with undo. Persist across restarts. Group available, upcoming, and ended or unavailable items. Preserve saved details if an item disappears. Do not infer ownership. Explain the empty state with a button back to Free.

Search locally by title and store with case-insensitive matching, clear button and useful no-results state. Tapping a card opens a native detail screen keyed by item ID. Show artwork with fallback, full title, store and destination hostname, description when present, offer terms, dates in the device timezone, price information and optional ratings with clear labels. Include Save, Android share sheet and a prominent context-aware action such as View giveaway, Play trial, View deal or View upcoming offer. Share the title and validated public offer URL. Disable claim actions for expired or unsafe offers. If data is stale, show Check availability instead of promising a claim.

For Epic explain signing in, checking the zero total, completing checkout and confirming the library entry. For Steam distinguish Add to Account from temporary Play access. Explain that keys may run out, regions and account eligibility can vary, and packs may need a base game. The current API does not guarantee region, entitlement, base-game requirement or product type. Use explicit evidence when available, otherwise say Check store terms. Flag likely packs or DLC cautiously. Never call every giveaway a full game. Never invent requirements or deadlines.

Settings should include theme, notification preferences, last successful sync, clear cached feed/images without losing bookmarks, privacy at https://www.lootops.me/privacy and website at https://www.lootops.me/. Add optional reading links to /best-free-pc-games and /free-steam-games only after verifying they are live and useful. These are website pages, not JSON endpoints.

## Existing LootOps HTTP API

Use configurable HTTPS base URL https://www.lootops.me/ with relative paths below. These contracts are based on the web repository. Verify deployment separately with a normal GET and Accept: application/json before relying on live availability. Check response code, final host, media type and shape. Report any discrepancies. The three read routes have no app authentication requirement in the supplied source. Do not invent API keys, send cookies, scrape providers, call notification or visit routes, write server files, or call refresh=true. Manual refresh uses a normal GET. Never use the website's private environment variables.

Prefer ONE GET api/games for a shared feed and filter locally. Avoid fetching all three endpoints on launch. There is no documented individual game endpoint, pagination cursor, user account, remote favorites, push registration or price-history time series. Resolve detail screens from the repository by ID.

GET https://www.lootops.me/api/games
Returns an object with lastUpdated (ISO timestamp), cached (boolean), expiresInSeconds (number), items (array of GameItem), stats (object with numeric totalFreeToKeep, totalUpcoming, totalFreeToPlay, totalDeals, totalEndingSoon and maxDiscount). Treat stats as a snapshot. Derive displayed counts after filtering and expiration checks.

GameItem wire model, using TypeScript notation for clarity. Implement matching Kotlin DTOs and a separate validated domain model.

    id: string
    title: string
    slug?: string
    description?: string
    imageUrl: string
    storeName: string
    storeUrl: string
    gameType: 'giveaway' | 'free-to-play' | 'on-sale' | 'deal' | 'upcoming'
    originalPrice: number | null
    currentPrice: number | null
    currency: string
    discountPercent: number | null
    promotionStart: string | null
    promotionEnd: string | null
    historicalLow: number | null
    historicalLowCurrency: string | null
    isGiveaway: boolean
    isFreeToPlay: boolean
    isUpcoming: boolean
    isEndingSoon: boolean
    lastUpdated: string
    source: 'epic' | 'steam' | 'cheapshark'
    dealRating?: number | null
    metacriticScore?: number | null
    steamRatingPercent?: number | null
    score: number

Known storeName values include Epic Games Store, Steam, GOG, Humble Store, GreenManGaming, Fanatical, Gamesplanet and Other. Source refers to the provider and may differ from the destination store. Support unknown future values, null optional fields and extra JSON keys. Parse timestamps as ISO 8601 instants. Treat prices as major currency units and use decimal money handling. Format by supplied currency and locale. Do not hardcode exchange rates. Only show a historical-low badge for a positive comparable current price at or below a valid historical low in the same currency.

Optional filtered endpoints for reference or targeted requests:

- GET api/free-games returns {lastChecked, lastUpdated, count, items}. category accepts all, free-to-keep, other (alias third-party), free-to-play, coming-soon (alias upcoming), ending-soon. Default includes giveaways and temporary trials. Upcoming requires an explicit filter on this route. free-to-keep selects giveaways whose storeName is not Other. other selects giveaways whose storeName is Other. ending-soon selects giveaways with isEndingSoon. store is a case-insensitive exact store name or all.
- GET https://www.lootops.me/api/free-games?category=free-to-play&store=Steam
- GET https://www.lootops.me/api/free-games?category=coming-soon&store=Epic%20Games%20Store
- GET api/deals returns {lastUpdated, count, items}. Query options are store, minDiscount (integer percent), maxPrice (decimal), sortBy (best-deal, discount, price-low, ending-soon), limit (default 100). count is calculated before limit. No offset is documented.
- GET https://www.lootops.me/api/deals?store=Steam&minDiscount=50&maxPrice=20&sortBy=discount&limit=30
- Encode parameters with the HTTP client. Handle non-2xx responses including JSON errors with error and optional message, HTML error pages, timeouts, rate limits, malformed data and offline mode. Never display raw server internals.

## Data correctness and reliability

- Room is the UI source of truth. Observe with Flow and collect lifecycle-aware state. Show cached content immediately. Refresh on first load, on user request and on foreground return when stale. Use a five-minute foreground freshness threshold, respect HTTP cache headers and avoid duplicate concurrent fetches. The server or CDN can return older data. Distinguish server lastUpdated from local fetch time. Show a stale label for old feeds. Never change lastUpdated to now. Use reasonable timeouts, bounded retries with backoff for transient failures, and honor Retry-After.
- Validate before atomic replacement. Preserve last good data on failure. Do not let a malformed row crash the feed. Deduplicate by stable offer ID, keeping different stores and editions distinct. Distinguish valid empty results from unavailable data. On first launch without network show Retry. On later failures keep cached data and show a quiet offline notice. Use Coil memory/disk caching and placeholders for broken artwork.
- Inject a clock. Recheck on resume, at time boundaries and while visible. At now >= promotionEnd remove the offer from active results even offline, including trials. Future starts are upcoming. If an upcoming record reaches its start without updated confirmation, refresh and mark unconfirmed until verified. A missing end means no known deadline. Never invent a countdown. Use the 48-hour window for ending-soon giveaways with a known future end. Treat isFreeToPlay in this feed as temporary free access. Keep ongoing free-to-play editorial picks separate.
- Validate outbound URLs with a URI parser. Allow only HTTPS with a real host and no embedded credentials. Reject unsafe schemes. Verify store identity by exact host or proper subdomain boundaries. For Epic require store.epicgames.com product paths such as /p/slug or localized equivalents. Show third-party or redirect destinations honestly, especially CheapShark or key sites. Confirm unfamiliar destinations before opening, display the actual host and handle missing browser gracefully. Never guess product links, submit credentials, automate checkout or download executables.

## Optional alerts, implemented locally

Default off. Offer opt-in new giveaway alerts and saved-offer expiry reminders. Explain background checks before requesting notification permission on applicable Android versions. Respect refusal and disabled channels. Use unique WorkManager periodic work with network constraints for feed sync, approximately hourly, only while enabled. Use local scheduled work for saved reminders roughly 24 hours before a known deadline. Explain timing is approximate. Avoid exact alarms and foreground services. Cancel obsolete work when offers change, expire, are unsaved or notifications are disabled. Persist deduplication keys by offer ID, promotion window and alert type. Baseline existing offers silently on opt-in. Never alert for stale, expired or unconfirmed promotions. A notification opens the matching detail or an unavailable state. No Firebase or server changes required.

## Verification and handoff

1. Write unit tests for JSON parsing, nulls, unknown values, filtering, sorting, deduplication, money, deadline boundaries, timezone formatting, URL safety, offline fallback, bookmarks and alert deduplication. Use fixtures and MockWebServer. Keep production data live and test data isolated.
2. Add Compose UI tests for browsing, filtering, opening details, saving, restarting, empty/error states and notification denial. Test narrow phones, tablets, dark mode, large text and offline behavior. Verify browser launches with a test double. Do not send actual messages or redeem offers.
3. Run Gradle unit tests, lint and assembleDebug. Run connected tests and capture screenshots when a device or emulator is available. Fix failures and rerun. Verify the actual debug APK path. If tooling or network is unavailable, state the precise blocker and which checks remain. Never claim a pass without output.
4. Deliver the complete Android Studio project, Gradle wrapper, icons, tests, README, API notes, build/install instructions, debug APK if built and release AAB instructions using owner-provided signing credentials outside Git. Include the permissions and local data retained. Document any live API mismatch, remaining limitations and release checks. Do not publish, push, or change production configuration.
5. Finish with a short summary of implemented screens, exact commands and results, artifact paths, and outstanding blockers. Make reasonable defaults and keep going without routine questions.
