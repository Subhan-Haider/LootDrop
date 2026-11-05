import HomePageClient from '@/components/HomePageClient';
import { BrowserExtensionsSection } from '@/components/BrowserExtensions';
import { getStaticInitialData } from '@/lib/static-deals';
import { optimizeImageUrl } from '@/lib/cdn';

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
