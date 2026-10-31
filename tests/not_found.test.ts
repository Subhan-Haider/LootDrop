import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('404 Page (Loot Not Found) Implementation', () => {
  const root = path.resolve(__dirname, '..');
  const notFoundPath = path.join(root, 'src/app/not-found.tsx');
  const notFoundActionsPath = path.join(root, 'src/components/NotFoundActions.tsx');

  it('verifies src/app/not-found.tsx exists and is readable', () => {
    expect(fs.existsSync(notFoundPath)).toBe(true);
  });

  it('exports proper metadata with noindex robots configuration', () => {
    const content = fs.readFileSync(notFoundPath, 'utf8');
    expect(content).toContain('title:');
    expect(content).toContain('404 - Loot Not Found | LootOps');
    expect(content).toContain('index: false');
    expect(content).toContain('follow: false');
  });

  it('contains header, footer, and gaming-themed 404 headings', () => {
    const content = fs.readFileSync(notFoundPath, 'utf8');
    expect(content).toContain('<Header />');
    expect(content).toContain('<Footer />');
    expect(content).toContain('Loot Not Found');
    expect(content).toContain('Quest Objective Missing');
    expect(content).toContain('404');
    expect(content).toContain('Popular Loot Zones');
  });

  it('links to core destinations: home, free games, and all deals', () => {
    const content = fs.readFileSync(notFoundPath, 'utf8');
    expect(content).toContain('href: \'/free-games\'');
    expect(content).toContain('href: \'/deals\'');
    expect(content).toContain('href: \'/about\'');
  });

  it('implements interactive search with iOS zoom prevention and 44px+ touch targets', () => {
    const actionsContent = fs.readFileSync(notFoundActionsPath, 'utf8');
    // Prevents iOS zoom by keeping text size at least 16px on mobile
    expect(actionsContent).toContain('text-base sm:text-sm');
    // Minimum 44px touch targets on controls
    expect(actionsContent).toContain('min-h-[50px]');
    expect(actionsContent).toContain('min-h-[46px]');
    expect(actionsContent).toContain('min-h-[44px]');
    expect(actionsContent).toContain('Search');
    expect(actionsContent).toContain('Return to Home Base');
  });

  it('includes interactive Easter Egg loot dice roll widget', () => {
    const actionsContent = fs.readFileSync(notFoundActionsPath, 'utf8');
    expect(actionsContent).toContain('Roll for Random Loot');
    expect(actionsContent).toContain('Roll for Loot');
    expect(actionsContent).toContain('Critical Roll!');
  });
});
