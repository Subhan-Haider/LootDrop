import Link from 'next/link';
import type { Metadata } from 'next';
import HomePageClient from '@/components/HomePageClient';
import { BrowserExtensionsSection } from '@/components/BrowserExtensions';
import { getStaticInitialData } from '@/lib/static-deals';
import { optimizeImageUrl } from '@/lib/cdn';

export const metadata: Metadata = {
  title: 'LootOps | Free PC Games & Best Game Deals',
  description:
    'Discover free PC games, limited-time giveaways, and incredible PC game deals across Epic Games Store, Steam, GOG, and authorized digital stores.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'LootOps - Free PC Games & Best Game Deals',
    description: 'Discover free games, limited-time giveaways, and incredible PC deals.',
    url: 'https://www.lootops.me',
    siteName: 'LootOps',
    type: 'website',
  },
};

export default function HomePage() {
  const initialData = getStaticInitialData();
  const activeGiveaways = (initialData?.items || []).filter(i => i.isGiveaway);
  const featured = [...activeGiveaways].sort((a, b) => {
    const aDirect = (a.storeName === 'Epic Games Store' || a.storeName === 'Steam' || a.storeName === 'GOG') && !a.id.includes('-gp-') ? 2 : (a.storeName !== 'Other' ? 1 : 0);
    const bDirect = (b.storeName === 'Epic Games Store' || b.storeName === 'Steam' || b.storeName === 'GOG') && !b.id.includes('-gp-') ? 2 : (b.storeName !== 'Other' ? 1 : 0);
    if (aDirect !== bDirect) return bDirect - aDirect;

    const priceDiff = (b.originalPrice || 0) - (a.originalPrice || 0);
    if (Math.abs(priceDiff) > 0.01) return priceDiff;

    const startA = a.promotionStart ? new Date(a.promotionStart).getTime() : 0;
    const startB = b.promotionStart ? new Date(b.promotionStart).getTime() : 0;
    if (startA !== startB) return startB - startA;

    return (b.score ?? 0) - (a.score ?? 0);
  })[0] || null;

  const preloadImage = featured?.imageUrl ? optimizeImageUrl(featured.imageUrl, 640) : null;

  return (
    <>
      {preloadImage && (
        <link
          rel="preload"
          as="image"
          href={preloadImage}
          fetchPriority="high"
        />
      )}
      <HomePageClient initialData={initialData}>
        <nav className="mx-auto max-w-7xl px-4 py-6 flex flex-wrap gap-4 underline" aria-label="Game guides">
          <Link href="/best-free-pc-games">Best free PC games</Link>
          <Link href="/free-steam-games">Free Steam games</Link>
        </nav>
        <BrowserExtensionsSection />
      </HomePageClient>
    </>
  );
}
