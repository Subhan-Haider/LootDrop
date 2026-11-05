import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Free PC Games & Limited-Time Giveaways | LootOps',
  description:
    'Claim 100% free PC games, limited-time giveaways, and promotional keys from Epic Games Store, Steam, and verified platforms. Keep forever with zero cost.',
  keywords: [
    'free pc games',
    'free games right now',
    'epic games free this week',
    'steam giveaways',
    'free game keys',
    '100 percent free to keep',
  ],
  alternates: {
    canonical: 'https://lootops.me/free-games',
  },
  openGraph: {
    title: 'Free PC Games & Limited-Time Giveaways | LootOps',
    description:
      'Claim 100% free PC games, limited-time giveaways, and promotional keys from Epic Games Store, Steam, and verified platforms.',
    url: 'https://lootops.me/free-games',
    siteName: 'LootOps',
    type: 'website',
  },
};

export default function FreeGamesLayout({ children }: { children: React.ReactNode }) {
  return children;
}

