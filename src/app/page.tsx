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
    canonical: 'https://lootops.me',
  },
  openGraph: {
    title: 'LootOps - Free PC Games & Best Game Deals',
    description: 'Discover free games, limited-time giveaways, and incredible PC deals.',
    url: 'https://lootops.me',
    siteName: 'LootOps',
    type: 'website',
  },
};

export default function HomePage() {
  const initialData = getStaticInitialData();
  const featured =
    initialData?.items.find(i => i.isGiveaway && i.storeName !== 'Other') ||
    initialData?.items.find(i => i.isGiveaway) ||
    null;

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
        <BrowserExtensionsSection />
      </HomePageClient>
    </>
  );
}
