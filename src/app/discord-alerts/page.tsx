import type { Metadata } from 'next';
import { BellRing } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { DiscordSubscriptionForm } from '@/components/DiscordSubscriptionForm';

export const metadata: Metadata = {
  title: 'Discord Alerts | LootOps',
  description: 'Get free-game alerts for Steam and Epic Games Store in your Discord channel.',
  alternates: { canonical: '/discord-alerts' },
};

export default function DiscordAlertsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF8]">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:py-20">
        <div className="rounded-2xl border border-[#E5EAE5] bg-white p-6 shadow-xs sm:p-10">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#15803D]">
            <BellRing aria-hidden="true" className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-[#17211B] sm:text-4xl">Discord Alerts</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#68736B] sm:text-base">
            Get automatic alerts for Steam and Epic Games Store giveaways in your Discord channel.
          </p>
          <DiscordSubscriptionForm />
        </div>
      </main>
      <Footer />
    </div>
  );
}
