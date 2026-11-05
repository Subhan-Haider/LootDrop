import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('404 Page (Loot Not Found) Implementation', () => {
  const root = path.resolve(__dirname, '..');
  const notFoundPath = path.join(root, 'src/app/not-found.tsx');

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
  });

  it('links to core destinations: home and free games with accessible 44px+ touch targets', () => {
    const content = fs.readFileSync(notFoundPath, 'utf8');
    expect(content).toContain('href="/"');
    expect(content).toContain('href="/free-games"');
    expect(content).toContain('Return to Home Base');
    expect(content).toContain('Claim Free Games');
    expect(content).toContain('min-h-[44px]');
  });

  it('keeps 404 page uncluttered without search form or extra cards', () => {
    const content = fs.readFileSync(notFoundPath, 'utf8');
    expect(content).not.toContain('<NotFoundActions');
    expect(content).not.toContain('Popular Loot Zones');
  });
});
