export async function sendLootOpsCloudNotification(url: string, notification: {
  title: string;
  message: string;
  url?: string;
}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...notification, source: 'LootOps' }),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  await response.body?.cancel().catch(() => {});
  return response.status;
}
