import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Gift, ShieldCheck, Zap, Mail, ArrowRight, ExternalLink } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About LootOps | Free PC Games & Best Deals Tracker',
  description:
    'LootOps is an independent platform tracking 100% free PC game giveaways on Epic Games Store and Steam, along with verified digital deals.',
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF8]">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-10 sm:space-y-12">
        {/* Hero */}
        <section className="text-center space-y-4">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-[#17211B] tracking-tight">
            About LootOps
          </h1>
          <p className="text-base sm:text-lg text-[#68736B] max-w-2xl mx-auto leading-relaxed">
            Discover free games and the best gaming deals across authorized PC digital storefronts.
          </p>
        </section>

        {/* Mission Statement */}
        <section className="rounded-2xl bg-white border border-[#E5EAE5] p-6 sm:p-10 shadow-xs space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-[#17211B]">
            Our Mission
          </h2>
          <p className="text-sm sm:text-base text-[#68736B] leading-relaxed">
            LootOps was built by <strong className="text-[#17211B] font-semibold">S. Tech Studio</strong> to make PC gaming accessible to everyone. We track official, 100% off limited-time game giveaways from primary stores like Epic Games Store and Steam, ensuring gamers never miss out on free-to-keep titles.
          </p>
          <p className="text-sm sm:text-base text-[#68736B] leading-relaxed">
            In addition to free promotions, our real-time deal engine aggregates discounted titles from verified digital distributors, highlighting historical lowest prices so you always get the best value for your gaming library.
          </p>
        </section>

        {/* Core Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl bg-white border border-[#E5EAE5] p-6 space-y-3 shadow-2xs">
            <div className="w-10 h-10 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <Gift className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#17211B]">100% Free Giveaways</h3>
            <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
              We monitor direct storefront giveaways where games are free to claim and yours to keep permanently.
            </p>
          </div>

          <div className="rounded-xl bg-white border border-[#E5EAE5] p-6 space-y-3 shadow-2xs">
            <div className="w-10 h-10 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#17211B]">Verified Stores Only</h3>
            <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
              Zero unauthorized key resellers. We strictly link to official publishers and authorized digital storefronts.
            </p>
          </div>

          <div className="rounded-xl bg-white border border-[#E5EAE5] p-6 space-y-3 shadow-2xs">
            <div className="w-10 h-10 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#17211B]">Real-Time Sync</h3>
            <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
              Automated sync hourly across Steam, Epic Games, and authorized distributors with instant currency conversion.
            </p>
          </div>
        </section>

        {/* Contact Section */}
        <section className="rounded-2xl bg-gradient-to-br from-white via-white to-[#F0FDF4] border border-[#BBF7D0] p-6 sm:p-10 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-[#15803D]" />
            <h2 className="text-xl sm:text-2xl font-bold text-[#17211B]">
              Get in Touch
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#68736B] leading-relaxed">
            Have questions, feedback, or a partnership inquiry? Reach out to our team directly.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <a
              href="https://support.subhanh.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-sm bg-[#15803D] hover:bg-[#166534] text-white shadow-xs transition-colors"
            >
              <span>Contact Support</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <a
              href="mailto:hello@subhanh.com"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg font-bold text-sm bg-white border border-[#E5EAE5] hover:border-[#15803D] text-[#17211B] hover:text-[#15803D] shadow-xs transition-colors"
            >
              <span>hello@subhanh.com</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
