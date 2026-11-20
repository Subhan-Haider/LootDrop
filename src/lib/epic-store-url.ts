import type { GameItem } from '@/types/game';

const EPIC_STORE = 'https://store.epicgames.com';
const PRODUCT_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

export function epicProductUrl(slug?: string | null): string | undefined {
  const value = slug?.trim();
  return value && PRODUCT_SLUG.test(value) ? `${EPIC_STORE}/p/${value}` : undefined;
}

export function directEpicProductUrl(value?: string): string | undefined {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.origin !== EPIC_STORE || url.username || url.password) return;
    const match = url.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?p\/([^/]+)\/?$/i);
    if (match) return epicProductUrl(match[1]);
  } catch {
    return undefined;
  }
}

export function knownEpicProductUrl(title: string): string | undefined {
  const normalized = title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (/^contractor the clean up part (2|ii)$/.test(normalized)) {
    return epicProductUrl('contractor-the-clean-up-part-ii-1b1b57');
  }
}

export function withEpicProductPage(item: GameItem): GameItem[] {
  if (item.storeName !== 'Epic Games Store') return [item];
  const storeUrl = knownEpicProductUrl(item.title) ?? directEpicProductUrl(item.storeUrl);
  if (!storeUrl) return [];
  return [storeUrl === item.storeUrl ? item : { ...item, storeUrl }];
}
