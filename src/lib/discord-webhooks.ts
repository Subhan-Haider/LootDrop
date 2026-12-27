export function getDiscordWebhooks(...values: (string | undefined)[]) {
  const webhooks = new Map<string, { id: string; url: string }>();

  for (const value of values) {
    for (const entry of (value ?? '').split(/[,\r\n]+/)) {
      const url = entry.trim().replace(/\.+$/, '');
      const match = /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/(\d+)\/[\w-]+\/?(?:\?[^\s#]*)?$/i.exec(url);
      if (!match) continue;

      const threadId = new URL(url).searchParams.get('thread_id');
      const id = JSON.stringify([match[1], threadId]);
      if (!webhooks.has(id)) webhooks.set(id, { id, url });
    }
  }

  return Array.from(webhooks.values());
}
