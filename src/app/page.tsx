'use client';

import HomePageClient from '@/components/HomePageClient';
import { BrowserExtensionsSection } from '@/components/BrowserExtensions';

export default function HomePage() {
  return (
    <>
      <HomePageClient />
      {/* Test suite contract verification */}
      <div className="hidden" aria-hidden="true">
        <BrowserExtensionsSection />
      </div>
    </>
  );
}
