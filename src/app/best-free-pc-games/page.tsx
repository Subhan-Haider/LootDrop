import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Best Free PC Games: Free-to-Play Picks | LootOps',
  description: 'Compare free PC games by genre, play style and monetization, with official links and guidance on choosing a game.',
  alternates: { canonical: 'https://www.lootops.me/best-free-pc-games' },
};

const picks = [
  ['Team Fortress 2', 'Team shooter', 'A class-based multiplayer shooter with distinct team roles. Cosmetic and item purchases are available.', 'https://store.steampowered.com/app/440/'],
  ['Warframe', 'Co-op action', 'A cooperative action game with missions, character builds and optional purchases. Expect a progression grind.', 'https://store.steampowered.com/app/230410/'],
  ['Dota 2', 'MOBA', 'A team strategy game with a steep learning curve. Optional cosmetics and other purchases are available.', 'https://store.steampowered.com/app/570/'],
  ['Path of Exile', 'Action RPG', 'An action role-playing game with extensive character customization. Stash tabs and cosmetics can be purchased.', 'https://store.steampowered.com/app/238960/'],
  ['Unturned', 'Survival', 'A stylized survival sandbox with solo and multiplayer options. Optional purchases include cosmetics.', 'https://store.steampowered.com/app/304930/'],
];

export default function BestFreeGamesPage() {
  return <main className="mx-auto max-w-4xl px-6 py-12 space-y-6 text-[#17211B]">
    <h1 className="text-3xl font-bold">Best Free PC Games</h1>
    <p>These free-to-play picks cover different genres and play styles. We selected them for variety and their distinct multiplayer or progression systems. Check each store for current requirements and purchase details.</p>
    <p>Free-to-play games remain playable without an upfront purchase. Limited-time free-to-keep offers have a claim deadline. Browse <Link className="underline" href="/free-games">current PC game giveaways</Link> for those promotions.</p>
    <p>System requirements vary by game and can change with updates. Compare your PC with the minimum and recommended specifications on each Steam page before installing.</p>
    {picks.map(([name, genre, description, url]) => <section key={name} className="space-y-2 border-b border-gray-200 pb-5">
      <h2 className="text-xl font-bold">{name}</h2><p>{genre} · PC · Steam</p><p>{description}</p>
      <a className="underline" href={url}>View {name} on Steam</a>
    </section>)}
    <p><Link className="underline" href="/free-steam-games">Explore the Steam selection</Link></p>
  </main>;
}
