# Search recovery and verification

## Deployment checks

The canonical host is https://www.lootops.me. Check HTTP and HTTPS requests to the apex and www hosts for a single permanent redirect to the matching canonical URL. Configure equivalent redirects at the CDN if it handles requests before Next.js.

Check /best-free-pc-games, /free-games, /free-steam-games, /deals, /about and /privacy for HTTP 200 and matching canonical tags. Check /robots.txt and /sitemap.xml. Submit only the canonical sitemap in Search Console and remove stale submissions after checking their ownership.

The free-games page reads the server's persisted game feed during rendering. Ensure the production process runs the background poller and can read and write data/cached_deals.json. Check its lastUpdated value and provider logs. The client refreshes through /api/games. The robots rules continue to block API crawling.

## Google inspection

Inspect the live canonical free-games URL in Search Console. Compare rendered HTML and screenshot with the browser, including game titles and counts. Check resource errors and React hydration errors. If listings are missing, inspect feed availability, server logs and deployment storage. Request indexing after verifying the live output. Repeat for the restored guide and inspect Google's selected canonical after recrawling.

Sample historical 404 and 5xx URLs from the Pages report. Restore useful content or redirect to a close equivalent. Leave genuinely removed pages at 404 or 410. Check server and CDN logs for current 5xx responses before validating fixes.

## Measurement

Export Search Console performance by page, query and date for equivalent periods. Record clicks, impressions, CTR and average position. Annotate deployment dates and compare the guide, giveaway hub and Steam page separately. Investigate the October decline and November spike by query and page before attributing a cause. Review indexing, broken links and offer freshness weekly. Recheck field Core Web Vitals when data becomes available.

Review store terms for full games, add-ons, regional restrictions and deadlines. The guide selections are editorial examples and do not claim hands-on testing. Check official requirements and monetization when updating them. Promote useful guides only in relevant communities where sharing is welcome.
