import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Mobile-First Responsive Design Requirements', () => {
  const root = path.resolve(__dirname, '..');

  it('configures standard mobile viewport in layout.tsx', () => {
    const layout = fs.readFileSync(path.join(root, 'src/app/layout.tsx'), 'utf8');
    expect(layout).toContain("width: 'device-width'");
    expect(layout).toContain('initialScale: 1');
  });

  it('enforces overflow-x: hidden, touch tap highlights, and reduced motion in globals.css', () => {
    const css = fs.readFileSync(path.join(root, 'src/app/globals.css'), 'utf8');
    expect(css).toContain('overflow-x: hidden');
    expect(css).toContain('-webkit-tap-highlight-color: transparent');
    expect(css).toContain('prefers-reduced-motion');
  });

  it('provides 44px minimum touch targets in Header for mobile controls', () => {
    const header = fs.readFileSync(path.join(root, 'src/components/Header.tsx'), 'utf8');
    // Currency toggle button on mobile
    expect(header).toContain('min-h-[44px] min-w-[44px]');
    // Menu links inside mobile drawer
    expect(header).toContain('min-h-[44px]');
  });

  it('prevents iOS zoom on SearchBar with text-base sm:text-sm and 44px min touch target', () => {
    const search = fs.readFileSync(path.join(root, 'src/components/SearchBar.tsx'), 'utf8');
    expect(search).toContain('text-base sm:text-sm');
    expect(search).toContain('min-h-[44px]');
  });

  it('features proportional 16:9 images, break-words, and 44px tap targets on GameCard', () => {
    const card = fs.readFileSync(path.join(root, 'src/components/GameCard.tsx'), 'utf8');
    expect(card).toContain('aspect-[16/9]');
    expect(card).toContain('break-words');
    expect(card).toContain('min-h-[44px]');
    expect(card).toContain('loading="lazy"');
  });

  it('uses responsive grid columns in GameGrid (1 column on mobile)', () => {
    const grid = fs.readFileSync(path.join(root, 'src/components/GameGrid.tsx'), 'utf8');
    expect(grid).toContain('grid-cols-1');
    expect(grid).toContain('sm:grid-cols-2');
    expect(grid).toContain('md:grid-cols-3');
    expect(grid).toContain('lg:grid-cols-4');
  });

  it('ensures DealsFilterPanel does not overflow on small screens and has 44px selects', () => {
    const filter = fs.readFileSync(path.join(root, 'src/components/FilterPanel.tsx'), 'utf8');
    expect(filter).toContain('min-w-0');
    expect(filter).toContain('min-h-[44px]');
  });

  it('enforces horizontally scrollable category tabs with 44px tap targets in Free Games', () => {
    const freeGames = fs.readFileSync(path.join(root, 'src/components/FreeGamesPageClient.tsx'), 'utf8');
    expect(freeGames).toContain('overflow-x-auto');
    expect(freeGames).toContain('no-scrollbar');
    expect(freeGames).toContain('min-h-[44px]');
  });

  it('prevents Free Games section count badges from splitting or wrapping onto multiple lines', () => {
    const freeGames = fs.readFileSync(path.join(root, 'src/components/FreeGamesPageClient.tsx'), 'utf8');
    expect(freeGames).toContain('{directFreeToKeepList.length} Active');
    expect(freeGames).toContain('{otherClaimsList.length} Available');
    expect(freeGames).toContain('whitespace-nowrap shrink-0');
  });

  it('prevents button overflow on GameCard by stacking price and using concise action labels', () => {
    const card = fs.readFileSync(path.join(root, 'src/components/GameCard.tsx'), 'utf8');
    const price = fs.readFileSync(path.join(root, 'src/components/PriceDisplay.tsx'), 'utf8');
    expect(price).toContain('flex flex-col justify-center min-w-0');
    expect(card).toContain('whitespace-nowrap');
    expect(card).toContain("if (game.isGiveaway) return 'Claim';");
  });
});
