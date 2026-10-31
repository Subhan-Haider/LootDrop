import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Browser Extensions Section Requirements', () => {
  const componentPath = path.resolve(__dirname, '../src/components/BrowserExtensions.tsx');
  const footerPath = path.resolve(__dirname, '../src/components/Footer.tsx');
  const homePath = path.resolve(__dirname, '../src/app/page.tsx');

  const componentContent = fs.readFileSync(componentPath, 'utf8');
  const footerContent = fs.readFileSync(footerPath, 'utf8');
  const homeContent = fs.readFileSync(homePath, 'utf8');

  it('contains the exact title and description', () => {
    expect(componentContent).toContain('Never Miss a Free Game');
    expect(componentContent).toContain(
      'Get notified about free games and limited-time giveaways on Epic Games and Steam.'
    );
  });

  it('contains the exact official installation links without modification', () => {
    const chromeUrl =
      'https://chromewebstore.google.com/detail/fbapdcgkainjgpgmopmgofaiieamenmi?utm_source=item-share-cb';
    const firefoxUrl =
      'https://addons.mozilla.org/en-US/firefox/addon/lootops-epic-steam-games/';
    const edgeUrl =
      'https://microsoftedge.microsoft.com/addons/detail/lootops-epic-steam-gam/lfgnmjjplgmbkbcbinoioclbmjkbejoe';

    expect(componentContent).toContain(chromeUrl);
    expect(componentContent).toContain(firefoxUrl);
    expect(componentContent).toContain(edgeUrl);
  });

  it('uses the exact required button labels', () => {
    expect(componentContent).toContain('Add to Chrome');
    expect(componentContent).toContain('Get Firefox Extension');
    expect(componentContent).toContain('Get for Edge');
  });

  it('enforces secure external link attributes (target="_blank" and rel="noopener noreferrer")', () => {
    expect(componentContent).toContain('target="_blank"');
    expect(componentContent).toContain('rel="noopener noreferrer"');
  });

  it('has an id="browser-extensions" anchor for smooth scrolling', () => {
    expect(componentContent).toContain('id="browser-extensions"');
  });

  it('includes official browser extension links in the website footer', () => {
    expect(footerContent).toContain('/#browser-extensions');
    expect(footerContent).toContain('Browser Extensions');
    expect(footerContent).toContain('https://chromewebstore.google.com/detail/fbapdcgkainjgpgmopmgofaiieamenmi?utm_source=item-share-cb');
    expect(footerContent).toContain('https://addons.mozilla.org/en-US/firefox/addon/lootops-epic-steam-games/');
    expect(footerContent).toContain('https://microsoftedge.microsoft.com/addons/detail/lootops-epic-steam-gam/lfgnmjjplgmbkbcbinoioclbmjkbejoe');
  });

  it('embeds BrowserExtensionsSection on the Home page', () => {
    expect(homeContent).toContain('<BrowserExtensionsSection />');
  });

  it('hides the Browser Extensions section on mobile screens (< md)', () => {
    expect(componentContent).toContain('hidden md:block');
  });

  it('ensures mobile header drawer does not link to desktop extensions', () => {
    const headerPath = path.resolve(__dirname, '../src/components/Header.tsx');
    const headerContent = fs.readFileSync(headerPath, 'utf8');
    expect(headerContent).not.toContain('href="/#browser-extensions"');
  });
});
