import { Suspense } from 'react';
import { connection } from 'next/server';
import { FreeGamesPage } from '@/components/FreeGamesPageClient';
import { getStaticInitialData } from '@/lib/static-deals';

async function Listings() {
  await connection();
  const data = getStaticInitialData();
  if (data) {
    const now = Date.now();
    data.items = data.items.filter(item => {
      const end = item.promotionEnd ? Date.parse(item.promotionEnd) : NaN;
      const start = item.promotionStart ? Date.parse(item.promotionStart) : NaN;
      return !(item.isGiveaway && (now >= end || now < start));
    });
  }
  return <FreeGamesPage initialData={data} />;
}

export default function Page() {
  return <Suspense fallback={<p>Loading free games…</p>}><Listings /></Suspense>;
}
