import type { Metadata } from 'next';
import Link from 'next/link';
import { LootMatch } from '@/components/LootMatch';

export const metadata: Metadata = {
  title: '404 - Loot Not Found | LootOps',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="min-h-dvh grid place-content-center text-center bg-[#f8faf8] text-[#17211b]">
      <h1 className="font-bold text-xl">
        <span className="block text-8xl font-black tracking-tight text-green-700">404</span>
        Loot Not Found
      </h1>
      <LootMatch />
      <Link href="/" className="min-h-[44px] text-sm font-semibold underline underline-offset-4">Back home</Link>
    </main>
  );
}
