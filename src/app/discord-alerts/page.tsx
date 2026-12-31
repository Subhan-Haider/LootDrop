import type { Metadata } from 'next';
import Image from 'next/image';
import { ArrowUpRight, BellRing, Clock3, Hash } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { DiscordSubscriptionForm } from '@/components/DiscordSubscriptionForm';

export const metadata: Metadata = {
  title: 'Discord Alerts | LootOps',
  description: 'Get free-game alerts for Steam and Epic Games Store in Discord or LootOps Cloud.',
  alternates: { canonical: '/discord-alerts' },
};

export default function DiscordAlertsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7f2]">
      <Header />
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-8 sm:py-14 lg:py-20">
        <div className="grid w-full overflow-hidden rounded-[1.75rem] border border-[#dce6db] bg-white shadow-[0_18px_65px_-40px_#1b3c29] lg:grid-cols-[1.15fr_1fr]">
          <section className="min-w-0 px-5 py-7 sm:px-10 sm:py-10 lg:p-12">
            <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-[#e2f4e8] text-[#146638]">
              <BellRing aria-hidden="true" className="size-5" />
            </span>
            <h1 className="mt-5 text-[clamp(2.125rem,5vw,3.5rem)] leading-none font-black tracking-[-0.055em] text-[#14271c]">
              Discord Alerts
            </h1>
            <p className="mt-4 max-w-sm text-[0.95rem] leading-7 text-[#4f6256]">
              Send free-game alerts from Steam and Epic Games Store to Discord or LootOps Cloud.
            </p>
            <DiscordSubscriptionForm />
          </section>

          <aside aria-labelledby="discord-alert-preview" className="relative isolate flex min-w-0 flex-col justify-center overflow-hidden border-t border-[#244d39] bg-[#112d21] px-5 py-8 text-white sm:p-10 lg:border-t-0 lg:border-l lg:p-12">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#2d5e43_0%,transparent_65%)]" />
            <h2 id="discord-alert-preview" className="text-xl font-extrabold tracking-tight">Discord alert preview</h2>
            <div className="mt-5 overflow-hidden rounded-2xl border border-white/15 bg-[#163529] shadow-[0_20px_44px_-18px_#081d14]">
              <div className="flex items-center gap-2 border-b border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-[#d6e8de] sm:px-5">
                <Hash aria-hidden="true" className="size-4 text-[#a8c5b5]" />
                free-games
              </div>
              <div className="flex min-w-0 items-start gap-3 p-4 sm:p-5">
                <Image src="/icon-192.png" alt="" width={36} height={36} className="size-9 shrink-0 rounded-full bg-[#e4f5e8] p-1" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-sm font-bold">LootOps</span>
                    <span className="rounded bg-[#d6eedc] px-1.5 py-0.5 text-[0.625rem] leading-none font-bold text-[#173f29]">APP</span>
                  </div>
                  <div className="mt-2 rounded-r-lg border-l-[3px] border-[#7ddd9e] bg-[#0f2a1f] p-3 sm:p-4">
                    <p className="text-[0.95rem] font-bold">Example giveaway</p>
                    <p className="mt-1 text-sm leading-6 text-[#c4dbcf]">Free to keep on Steam</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#b2cebd]">
                      <Clock3 aria-hidden="true" className="size-3.5" />
                      Ends in 2 days
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#9ce9b7]">
                      Claim game <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
