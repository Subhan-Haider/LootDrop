import type { Metadata } from 'next';
import Link from 'next/link';
export const metadata: Metadata = {
  title: 'Free Steam Games: Free-to-Play Picks & Giveaways | LootOps',
  description: 'Explore free-to-play Steam games, compare genres and purchases, and find limited-time Steam giveaways.',
  alternates: { canonical: 'https://www.lootops.me/free-steam-games' },
};
export default function SteamGamesPage() {
  return <main className="mx-auto max-w-4xl px-6 py-12 space-y-6 text-[#17211B]">
    <h1 className="text-3xl font-bold">Free Steam Games</h1>
    <p>Steam offers ongoing free-to-play games and occasional limited-time promotions. Free weekends generally end when the event ends. Check the store offer for details.</p>
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Free-to-play picks</h2>
      <ul className="space-y-3">
        <li><a className="underline" href="https://store.steampowered.com/app/230410/">Warframe</a> — cooperative action with character progression and optional purchases.</li>
        <li><a className="underline" href="https://store.steampowered.com/app/440/">Team Fortress 2</a> — team-based shooting with class roles and optional items.</li>
        <li><a className="underline" href="https://store.steampowered.com/app/570/">Dota 2</a> — competitive team strategy with cosmetic purchases.</li>
      </ul>
    </section>
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Claiming a Steam giveaway</h2>
      <p>Open the official store page, sign in and check the offer terms. If the game is free to keep, add it to your account before the deadline. A free weekend only grants access during the event. Packs may require a base game.</p>
      <Link className="underline" href="/free-games?store=steam">Browse Steam offers</Link>
    </section>
    <Link className="underline" href="/best-free-pc-games">Compare more free PC games</Link>
  </main>;
}
