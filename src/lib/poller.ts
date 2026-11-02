import { getAggregatedGamesData } from './cache';

const globalForPoller = global as unknown as {
  __lootopsBackgroundPollerActive?: boolean;
  __lootopsPollerTimer?: NodeJS.Timeout;
};

// Check every 5 minutes (300,000 ms) for brand new free games & expired deal purges
const CHECK_INTERVAL_MS = 5 * 60 * 1000;

export async function runServerDealCycle(): Promise<void> {
  try {
    console.log('[Server Deal Poller] Checking for newly released free PC games and sweeping expired deals...');
    // Force refresh checks Epic Games Store and Steam directly
    const data = await getAggregatedGamesData(true);
    console.log(`[Server Deal Poller] Deal cycle completed. ${data.items.length} total active deals tracked.`);
  } catch (err) {
    console.error('[Server Deal Poller] Error during server deal check cycle:', err);
  }
}

export function startServerBackgroundPoller(): void {
  // Prevent duplicate pollers during hot reloading or testing
  if (globalForPoller.__lootopsBackgroundPollerActive) {
    return;
  }
  globalForPoller.__lootopsBackgroundPollerActive = true;

  console.log('[Server Deal Poller] Initializing built-in server background poller (Every 5 minutes)...');

  // Initial check after 5 seconds to let server finish bootstrapping
  const initialTimer = setTimeout(() => {
    runServerDealCycle().catch(err => console.error('[Server Deal Poller] Initial check failed:', err));
  }, 5000);

  if (initialTimer.unref) {
    initialTimer.unref();
  }

  // Recurring interval running entirely inside the server
  globalForPoller.__lootopsPollerTimer = setInterval(() => {
    runServerDealCycle().catch(err => console.error('[Server Deal Poller] Scheduled check failed:', err));
  }, CHECK_INTERVAL_MS);

  if (globalForPoller.__lootopsPollerTimer.unref) {
    globalForPoller.__lootopsPollerTimer.unref();
  }
}

export function stopServerBackgroundPoller(): void {
  if (globalForPoller.__lootopsPollerTimer) {
    clearInterval(globalForPoller.__lootopsPollerTimer);
    globalForPoller.__lootopsPollerTimer = undefined;
  }
  globalForPoller.__lootopsBackgroundPollerActive = false;
}

