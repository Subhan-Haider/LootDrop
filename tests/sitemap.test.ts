import { describe, it, expect } from 'vitest';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';

describe('Sitemap and Domain Configuration', () => {
  it('generates a valid sitemap with canonical lootops.me domain by default', async () => {
    const entries = await sitemap();
    expect(entries).toHaveLength(8);

    const urls = entries.map(e => e.url);
    expect(urls).toContain('https://www.lootops.me/');
    expect(urls).toContain('https://www.lootops.me/free-games');
    expect(urls).toContain('https://www.lootops.me/deals');
    expect(urls).toContain('https://www.lootops.me/discord-alerts');
    expect(urls).toContain('https://www.lootops.me/about');
    expect(urls).toContain('https://www.lootops.me/privacy');

    expect(urls).toContain('https://www.lootops.me/best-free-pc-games');
    expect(urls).toContain('https://www.lootops.me/free-steam-games');
    entries.forEach(entry => expect(entry.lastModified).toBeUndefined());
  });

  it('generates a valid robots.txt pointing to the sitemap on lootops.me', async () => {
    const robotConfig = await robots();
    expect(robotConfig.sitemap).toBe('https://www.lootops.me/sitemap.xml');
    expect(robotConfig.rules).toBeDefined();
  });
});
