import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Mobile-Friendly Premium Footer Requirements', () => {
  const root = path.resolve(__dirname, '..');
  const footerPath = path.join(root, 'src/components/Footer.tsx');
  const footerContent = fs.readFileSync(footerPath, 'utf8');

  it('contains the LootOps logo and exact short description', () => {
    expect(footerContent).toContain('LootOps');
    expect(footerContent).not.toContain('LootDrop');
    expect(footerContent).toContain('src="/logo.png"');
    expect(footerContent).toContain('alt="LootOps Logo"');
    expect(footerContent).toContain('Discover free games and the best gaming deals.');
  });

  it('includes the Explore section with Home, Free Games, and All Deals', () => {
    expect(footerContent).toContain('Explore');
    expect(footerContent).toContain('href="/"');
    expect(footerContent).toContain('href="/free-games"');
    expect(footerContent).toContain('href="/deals"');
  });

  it('includes Browser Extensions section with exact official links and secure attributes', () => {
    expect(footerContent).toContain('Browser Extensions');
    expect(footerContent).toContain('Google Chrome');
    expect(footerContent).toContain(
      'https://chromewebstore.google.com/detail/fbapdcgkainjgpgmopmgofaiieamenmi?utm_source=item-share-cb'
    );
    expect(footerContent).toContain('Mozilla Firefox');
    expect(footerContent).toContain(
      'https://addons.mozilla.org/en-US/firefox/addon/lootops-epic-steam-games/'
    );
    expect(footerContent).toContain('Microsoft Edge');
    expect(footerContent).toContain(
      'https://microsoftedge.microsoft.com/addons/detail/lootops-epic-steam-gam/lfgnmjjplgmbkbcbinoioclbmjkbejoe'
    );
    expect(footerContent).toContain('target="_blank"');
    expect(footerContent).toContain('rel="noopener noreferrer"');
  });

  it('includes About section with working About LootOps, Privacy Policy, and Contact', () => {
    expect(footerContent).toContain('About LootOps');
    expect(footerContent).toContain('https://about.subhanh.com/');
    expect(footerContent).toContain('href="/privacy"');
    expect(footerContent).toContain('hello@subhanh.com');
  });

  it('displays the required bottom bar with dynamic year and tagline', () => {
    expect(footerContent).toContain('new Date().getFullYear()');
    expect(footerContent).toContain('LootOps. All rights reserved.');
    expect(footerContent).toContain('Free games. Great deals.');
  });

  it('enforces 44px minimum touch targets on mobile links', () => {
    expect(footerContent).toContain('min-h-[44px]');
  });
});
