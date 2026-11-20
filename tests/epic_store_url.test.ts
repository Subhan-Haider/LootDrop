import { describe, expect, it } from 'vitest';
import { directEpicProductUrl, withEpicProductPage } from '@/lib/epic-store-url';
import type { GameItem } from '@/types/game';

const genericUrl = 'https://store.epicgames.com/free-games';

describe('Epic product links', () => {
  it('repairs cached Contractor giveaway links to the verified product page', () => {
    const item = {
      title: 'Contractor: The Clean Up Part 2',
      storeName: 'Epic Games Store',
      storeUrl: genericUrl,
    } as GameItem;

    expect(withEpicProductPage(item)).toEqual([{
      ...item,
      storeUrl: 'https://store.epicgames.com/p/contractor-the-clean-up-part-ii-1b1b57',
    }]);
    expect(withEpicProductPage({ ...item, title: 'Unknown giveaway' })).toEqual([]);
  });

  it('accepts localized product links and rejects storefronts and lookalike hosts', () => {
    expect(directEpicProductUrl('https://store.epicgames.com/en-US/p/example-123?lang=en-US'))
      .toBe('https://store.epicgames.com/p/example-123');
    expect(directEpicProductUrl(genericUrl)).toBeUndefined();
    expect(directEpicProductUrl('https://store.epicgames.com.example.org/p/example')).toBeUndefined();
  });
});
