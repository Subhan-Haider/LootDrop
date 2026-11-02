export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startServerBackgroundPoller } = await import('@/lib/poller');
    startServerBackgroundPoller();
  }
}

