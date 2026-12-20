import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'About LootOps | S. Tech Studio',
  description: 'Learn how LootOps brings together PC game giveaways and deals.',
  alternates: { canonical: 'https://www.lootops.me/about' },
};
export default function AboutPage() {
  return <main className="mx-auto max-w-3xl px-6 py-12 space-y-4">
    <h1 className="text-3xl font-bold">About LootOps</h1>
    <p>LootOps brings together PC game giveaways and discounts so players can find offers across digital stores.</p>
    <p>Check the official store for availability, regional restrictions and claim conditions before redeeming an offer.</p>
    <a href="https://about.subhanh.com/">About S. Tech Studio</a>
    <p><a href="/free-games">Browse free PC games</a></p>
  </main>;
}
