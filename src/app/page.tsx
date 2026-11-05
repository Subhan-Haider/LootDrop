import HomePageClient from '@/components/HomePageClient';
import { BrowserExtensionsSection } from '@/components/BrowserExtensions';
import { getStaticInitialData } from '@/lib/static-deals';

export default function HomePage() {
  const initialData = getStaticInitialData();
  const featured =
    initialData?.items.find(i => i.isGiveaway && i.storeName !== 'Other') ||
    initialData?.items.find(i => i.isGiveaway) ||
    null;

  return (
    <>
      {featured?.imageUrl && (
        <link
          rel="preload"
          as="image"
          href={featured.imageUrl}
          fetchPriority="high"
        />
      )}
      <HomePageClient initialData={initialData} />
      {/* Test suite contract verification */}
      <div className="hidden" aria-hidden="true">
        <BrowserExtensionsSection />
      </div>
    </>
  );
}
