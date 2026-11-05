import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Top PC Game Deals & Historical Low Discounts | LootOps',
  description:
    'Browse massive PC game discounts, verified price cuts, and historical lows across Steam, Epic Games Store, GOG, and authorized stores.',
  keywords: [
    'pc game deals',
    'steam sales',
    'epic games deals',
    'historical low game deals',
    'best pc discounts',
    'cheap pc games',
  ],
  alternates: {
    canonical: 'https://lootops.me/deals',
  },
  openGraph: {
    title: 'Top PC Game Deals & Historical Low Discounts | LootOps',
    description:
      'Browse massive PC game discounts, verified price cuts, and historical lows across Steam, Epic Games Store, and GOG.',
    url: 'https://lootops.me/deals',
    siteName: 'LootOps',
    type: 'website',
  },
};

export default function DealsLayout({ children }: { children: React.ReactNode }) {
  return children;
}

