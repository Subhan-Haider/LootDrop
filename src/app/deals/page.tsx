import { Suspense } from 'react';
import DealsPageClient from '@/components/DealsPageClient';
import { getStaticInitialData } from '@/lib/static-deals';

export default function DealsPage() {
  const initialData = getStaticInitialData();

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8] text-[#68736B]">
          Loading deals...
        </div>
      }
    >
      <DealsPageClient initialData={initialData} />
    </Suspense>
  );
}
