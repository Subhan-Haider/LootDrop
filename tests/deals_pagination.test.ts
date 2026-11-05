import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Deals Page Pagination & View More Button', () => {
  it('reads cached deals and verifies more than 8 deals exist', () => {
    const filePath = path.join(process.cwd(), 'data', 'cached_deals.json');
    expect(fs.existsSync(filePath)).toBe(true);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const deals = data.items.filter(
      (i: any) => i.gameType === 'on-sale' || i.gameType === 'deal' || (!i.isGiveaway && !i.isFreeToPlay && !i.isUpcoming)
    );
    expect(deals.length).toBeGreaterThan(8);
  });

  it('verifies DealsPageClient defines PAGE_SIZE = 8 and renders View More Deals button', () => {
    const clientPath = path.join(process.cwd(), 'src', 'components', 'DealsPageClient.tsx');
    expect(fs.existsSync(clientPath)).toBe(true);
    const code = fs.readFileSync(clientPath, 'utf-8');

    expect(code).toContain('const PAGE_SIZE = 8;');
    expect(code).toContain('view-more-deals-btn');
    expect(code).toContain('View More Deals');
    expect(code).toContain('hasMore');
  });

  it('verifies DealsPage is a server component passing initialData from getStaticInitialData', () => {
    const pagePath = path.join(process.cwd(), 'src', 'app', 'deals', 'page.tsx');
    const code = fs.readFileSync(pagePath, 'utf-8');

    expect(code).not.toContain("'use client'");
    expect(code).toContain('getStaticInitialData()');
    expect(code).toContain('<DealsPageClient');
    expect(code).toContain('initialData={initialData}');
  });

  it('verifies api/deals route includes both on-sale and deal gameTypes', () => {
    const apiPath = path.join(process.cwd(), 'src', 'app', 'api', 'deals', 'route.ts');
    const code = fs.readFileSync(apiPath, 'utf-8');

    expect(code).toContain("i.gameType === 'on-sale' || i.gameType === 'deal'");
  });
});
