import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { Shield, Lock, EyeOff } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy | LootOps',
  description: 'Privacy Policy for LootOps - learn how we respect your privacy with zero tracking cookies and transparent deal linking.',
  alternates: {
    canonical: '/privacy',
  },
  openGraph: {
    title: 'Privacy Policy | LootOps',
    description: 'Privacy Policy for LootOps - transparent, cookie-free gaming deals.',
    url: 'https://www.lootops.me/privacy',
    siteName: 'LootOps',
    type: 'website',
  },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF8]">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-8">
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-black text-[#17211B] tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-[#68736B]">
            Last updated: October 2026
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E5EAE5] p-6 sm:p-10 shadow-xs space-y-8 text-sm sm:text-base text-[#68736B] leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#17211B] flex items-center gap-2">
              <EyeOff className="w-5 h-5 text-[#15803D]" />
              <span>1. Information We Do Not Collect</span>
            </h2>
            <p>
              LootOps does not require user accounts, passwords, or personal profiles. We do not collect names, credit card information, or physical addresses. Your currency preference (USD / CAD) is stored locally on your device in your browser&apos;s localStorage for your convenience.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#17211B] flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#15803D]" />
              <span>2. External Links &amp; Third-Party Stores</span>
            </h2>
            <p>
              When you click on &ldquo;Claim Free Game&rdquo; or &ldquo;View Deal&rdquo;, you are redirected directly to authorized digital storefronts such as Epic Games Store, Steam, GOG, or CheapShark partner retailers. Each of these external platforms has its own independent privacy policy and terms of service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#17211B] flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#15803D]" />
              <span>3. Browser Extensions</span>
            </h2>
            <p>
              Our official browser extensions for Chrome, Firefox, and Edge run client-side background checks for free game updates. They do not track your browsing history, inject advertising, or harvest personal data.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#17211B]">
              4. Discord Alerts
            </h2>
            <p>
              When you subscribe to Discord alerts, LootOps stores the webhook URL you submit so it can post free-game alerts to your channel. To remove the saved URL, enter it on the{' '}
              <Link href="/discord-alerts" className="font-bold text-[#15803D] hover:underline">Discord Alerts page</Link>{' '}
              and choose Unsubscribe.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#17211B]">
              5. Contact
            </h2>
            <p>
              If you have any questions or feedback regarding our privacy practices, please contact us at{' '}
              <a href="https://support.subhanh.com/" target="_blank" rel="noopener noreferrer" className="text-[#15803D] font-bold hover:underline">
                https://support.subhanh.com/
              </a>{' '}
              or via email at{' '}
              <a href="mailto:hello@subhanh.com" className="text-[#15803D] font-bold hover:underline">
                hello@subhanh.com
              </a>.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
