'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ArrowUp, Mail } from 'lucide-react';

function YouTubeIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"
        fill="#FF0000"
      />
      <path d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" fill="#FFFFFF" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="footer-ig-grad" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" stroke="url(#footer-ig-grad)" strokeWidth="2.2" />
      <circle cx="12" cy="12" r="4.2" stroke="url(#footer-ig-grad)" strokeWidth="2.2" />
      <circle cx="17.2" cy="6.8" r="1.3" fill="url(#footer-ig-grad)" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298-.002.595.042.88.13V9.4a6.33 6.33 0 0 0-.88-.07A6.34 6.34 0 0 0 3.14 15.7a6.34 6.34 0 0 0 9.8 5.34c.48-.34.9-.75 1.25-1.22.42-.58.7-1.25.82-1.96V9.01a8.16 8.16 0 0 0 4.58 1.41V6.97c0-.09 0-.19 0-.28z"
        fill="#111827"
      />
    </svg>
  );
}

function ChromeSmallIcon() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M12 0C8.21 0 4.831 1.757 2.632 4.501l3.953 6.848A5.454 5.454 0 0 1 12 6.545h10.691A12 12 0 0 0 12 0z"
        fill="#EA4335"
      />
      <path
        d="M1.931 5.47A11.943 11.943 0 0 0 0 12c0 6.012 4.42 10.991 10.189 11.864l3.953-6.847a5.45 5.45 0 0 1-6.865-2.29z"
        fill="#34A853"
      />
      <path
        d="M15.273 7.636a5.446 5.446 0 0 1 1.45 7.09l-5.344 9.258c.206.01.413.016.621.016 6.627 0 12-5.373 12-12 0-1.54-.29-3.011-.818-4.364z"
        fill="#FBBC05"
      />
      <circle cx="12" cy="12" r="4.364" fill="#4285F4" />
      <circle cx="12" cy="12" r="4.364" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  );
}

function FirefoxSmallIcon() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M8.824 7.287c.008 0 .004 0 0 0zm-2.8-1.4c.006 0 .003 0 0 0zm16.754 2.161c-.505-1.215-1.53-2.528-2.333-2.943.654 1.283 1.033 2.57 1.177 3.53l.002.02c-1.314-3.278-3.544-4.6-5.366-7.477-.091-.147-.184-.292-.273-.446a3.545 3.545 0 01-.13-.24 2.118 2.118 0 01-.172-.46.03.03 0 00-.027-.03.038.038 0 00-.021 0l-.006.001a.037.037 0 00-.01.005L15.624 0c-2.585 1.515-3.657 4.168-3.932 5.856a6.197 6.197 0 00-2.305.587.297.297 0 00-.147.37c.057.162.24.24.396.17a5.622 5.622 0 012.008-.523l.067-.005a5.847 5.847 0 011.957.222l.095.03a5.816 5.816 0 01.616.228c.08.036.16.073.238.112l.107.055a5.835 5.835 0 01.368.211 5.953 5.953 0 012.034 2.104c-.62-.437-1.733-.868-2.803-.681 4.183 2.09 3.06 9.292-2.737 9.02a5.164 5.164 0 01-1.513-.292 4.42 4.42 0 01-.538-.232c-1.42-.735-2.593-2.121-2.74-3.806 0 0 .537-2 3.845-2 .357 0 1.38-.998 1.398-1.287-.005-.095-2.029-.9-2.817-1.677-.422-.416-.622-.616-.8-.767a3.47 3.47 0 00-.301-.227 5.388 5.388 0 01-.032-2.842c-1.195.544-2.124 1.403-2.8 2.163h-.006c-.46-.584-.428-2.51-.402-2.913-.006-.025-.343.176-.389.206-.406.29-.787.616-1.136.974-.397.403-.76.839-1.085 1.303a9.816 9.816 0 00-1.562 3.52c-.003.013-.11.487-.19 1.073-.013.09-.026.181-.037.272a7.8 7.8 0 00-.069.667l-.002.034-.023.387-.001.06C.386 18.795 5.593 24 12.016 24c5.752 0 10.527-4.176 11.463-9.661.02-.149.035-.298.052-.448.232-1.994-.025-4.09-.753-5.844z"
        fill="url(#col-firefox-grad)"
      />
      <defs>
        <linearGradient id="col-firefox-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF9400" />
          <stop offset="0.5" stopColor="#FF3B30" />
          <stop offset="1" stopColor="#9059FF" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function EdgeSmallIcon() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path
        d="M21.86 17.86q.14 0 .25.12.1.13.1.25t-.11.33l-.32.46-.43.53-.44.5q-.21.25-.38.42l-.22.23q-.58.53-1.34 1.04-.76.51-1.6.91-.86.4-1.74.64t-1.67.24q-.9 0-1.69-.28-.8-.28-1.48-.78-.68-.5-1.22-1.17-.53-.66-.92-1.44-.38-.77-.58-1.6-.2-.83-.2-1.67 0-1 .32-1.96.33-.97.87-1.8.14.95.55 1.77.41.82 1.02 1.5.6.68 1.38 1.21.78.54 1.64.9.86.36 1.77.56.92.2 1.8.2 1.12 0 2.18-.24 1.06-.23 2.06-.72l.2-.1.2-.05zm-15.5-1.27q0 1.1.27 2.15.27 1.06.78 2.03.51.96 1.24 1.77.74.82 1.66 1.4-1.47-.2-2.8-.74-1.33-.55-2.48-1.37-1.15-.83-2.08-1.9-.92-1.07-1.58-2.33T.36 14.94Q0 13.54 0 12.06q0-.81.32-1.49.31-.68.83-1.23.53-.55 1.2-.96.66-.4 1.35-.66.74-.27 1.5-.39.78-.12 1.55-.12.7 0 1.42.1.72.12 1.4.35.68.23 1.32.57.63.35 1.16.83-.35 0-.7.07-.33.07-.65.23v-.02q-.63.28-1.2.74-.57.46-1.05 1.04-.48.58-.87 1.26-.38.67-.65 1.39-.27.71-.42 1.44-.15.72-.15 1.38zM11.96.06q1.7 0 3.33.39 1.63.38 3.07 1.15 1.43.77 2.62 1.93 1.18 1.16 1.98 2.7.49.94.76 1.96.28 1 .28 2.08 0 .89-.23 1.7-.24.8-.69 1.48-.45.68-1.1 1.22-.64.53-1.45.88-.54.24-1.11.36-.58.13-1.16.13-.42 0-.97-.03-.54-.03-1.1-.12-.55-.1-1.05-.28-.5-.19-.84-.5-.12-.09-.23-.24-.1-.16-.1-.33 0-.15.16-.35.16-.2.35-.5.2-.28.36-.68.16-.4.16-.95 0-1.06-.4-1.96-.4-.91-1.06-1.64-.66-.74-1.52-1.28-.86-.55-1.79-.89-.84-.3-1.72-.44-.87-.14-1.76-.14-1.55 0-3.06.45T.94 7.55q.71-1.74 1.81-3.13 1.1-1.38 2.52-2.35Q6.68 1.1 8.37.58q1.7-.52 3.58-.52Z"
        fill="url(#col-edge-grad)"
      />
      <defs>
        <linearGradient id="col-edge-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0078D7" />
          <stop offset="0.6" stopColor="#00BCF2" />
          <stop offset="1" stopColor="#00B294" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Footer() {
  const pathname = usePathname();
  const [currentYear, setCurrentYear] = useState<number>(2026);

  useEffect(() => {
    setCurrentYear(new Date().getFullYear());
  }, []);

  const handleScrollTop = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname === '/') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToTopAlways = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#E5EAE5] bg-white text-[#68736B] mt-auto">
      <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12 text-center space-y-6">
        {/* Top 5 Circular Action & Social Platform Icons (Matches example's top social bar) */}
        <div className="flex items-center justify-center gap-3 sm:gap-4">
          <a
            href="https://www.youtube.com/@ImgConvertPro"
            target="_blank"
            rel="noopener noreferrer"
            className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-full bg-[#F8FAF8] border border-[#E5EAE5] hover:border-[#FF0000]/40 hover:bg-[#FEE2E2] flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95"
            title="YouTube Channel (@ImgConvertPro)"
            aria-label="ImgConvertPro on YouTube"
          >
            <YouTubeIcon />
          </a>

          <a
            href="https://www.instagram.com/subhan_haid"
            target="_blank"
            rel="noopener noreferrer"
            className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-full bg-[#F8FAF8] border border-[#E5EAE5] hover:border-[#d6249f]/40 hover:bg-[#FDF2F8] flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95"
            title="Instagram Profile (@subhan_haid)"
            aria-label="Subhan Haider on Instagram"
          >
            <InstagramIcon />
          </a>

          <a
            href="https://www.tiktok.com/@s.subhan.haider"
            target="_blank"
            rel="noopener noreferrer"
            className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-full bg-[#F8FAF8] border border-[#E5EAE5] hover:border-[#111827]/40 hover:bg-[#F3F4F6] flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95"
            title="TikTok Profile (@s.subhan.haider)"
            aria-label="Subhan Haider on TikTok"
          >
            <TikTokIcon />
          </a>

          <a
            href="https://support.subhanh.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-full bg-[#F8FAF8] border border-[#E5EAE5] hover:border-[#15803D] hover:bg-[#DCFCE7] text-[#17211B] hover:text-[#15803D] flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95"
            title="Contact Support (hello@subhanh.com)"
            aria-label="Contact LootOps Support"
          >
            <Mail className="w-5 h-5" />
          </a>

          <button
            type="button"
            onClick={scrollToTopAlways}
            className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-full bg-[#F8FAF8] border border-[#BBF7D0] hover:bg-[#DCFCE7] text-[#15803D] flex items-center justify-center transition-all shadow-2xs hover:scale-105 active:scale-95"
            title="Scroll to top"
            aria-label="Scroll back to top"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        </div>

        {/* Short Centered Description (Matches example's centered explanation) */}
        <p className="text-xs sm:text-sm text-[#68736B] max-w-sm mx-auto leading-relaxed">
          Discover free games and the best gaming deals.
        </p>

        {/* 3 Compact Centered Link Columns (Matches example's multi-column centered grid) */}
        <div className="grid grid-cols-3 gap-2 sm:gap-6 max-w-lg mx-auto text-xs sm:text-sm py-1">
          {/* Column 1: Explore */}
          <div className="space-y-1">
            <h4 className="font-bold text-[11px] sm:text-xs text-[#17211B] uppercase tracking-wider mb-1">
              Explore
            </h4>
            <div className="space-y-0.5">
              <Link
                href="/"
                onClick={handleScrollTop}
                className="flex items-center justify-center min-h-[44px] py-1 text-[#68736B] hover:text-[#15803D] active:text-[#15803D] transition-colors leading-tight text-center"
              >
                Home
              </Link>
              <Link
                href="/free-games"
                className="flex items-center justify-center min-h-[44px] py-1 text-[#68736B] hover:text-[#15803D] active:text-[#15803D] transition-colors leading-tight text-center"
              >
                Free Games
              </Link>
              <Link
                href="/deals"
                className="flex items-center justify-center min-h-[44px] py-1 text-[#68736B] hover:text-[#15803D] active:text-[#15803D] transition-colors leading-tight text-center"
              >
                All Deals
              </Link>
            </div>
          </div>

          {/* Column 2: Browser Extensions */}
          <div className="space-y-1">
            <h4 className="font-bold text-[11px] sm:text-xs text-[#17211B] uppercase tracking-wider mb-1">
              <Link href="/#browser-extensions" className="hover:text-[#15803D] transition-colors">
                Browser Extensions
              </Link>
            </h4>
            <div className="space-y-0.5">
              <a
                href="https://chromewebstore.google.com/detail/fbapdcgkainjgpgmopmgofaiieamenmi?utm_source=item-share-cb"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 min-h-[44px] py-1 text-[#68736B] hover:text-[#15803D] active:text-[#15803D] transition-colors leading-tight text-center"
              >
                <ChromeSmallIcon />
                <span>Google Chrome</span>
              </a>
              <a
                href="https://addons.mozilla.org/en-US/firefox/addon/lootops-epic-steam-games/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 min-h-[44px] py-1 text-[#68736B] hover:text-[#15803D] active:text-[#15803D] transition-colors leading-tight text-center"
              >
                <FirefoxSmallIcon />
                <span>Mozilla Firefox</span>
              </a>
              <a
                href="https://microsoftedge.microsoft.com/addons/detail/lootops-epic-steam-gam/lfgnmjjplgmbkbcbinoioclbmjkbejoe"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 min-h-[44px] py-1 text-[#68736B] hover:text-[#15803D] active:text-[#15803D] transition-colors leading-tight text-center"
              >
                <EdgeSmallIcon />
                <span>Microsoft Edge</span>
              </a>
            </div>
          </div>

          {/* Column 3: About */}
          <div className="space-y-1">
            <h4 className="font-bold text-[11px] sm:text-xs text-[#17211B] uppercase tracking-wider mb-1">
              About
            </h4>
            <div className="space-y-0.5">
              <a
                href="https://about.subhanh.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center min-h-[44px] py-1 text-[#68736B] hover:text-[#15803D] active:text-[#15803D] transition-colors leading-tight text-center"
              >
                About LootOps
              </a>
              <Link
                href="/privacy"
                className="flex items-center justify-center min-h-[44px] py-1 text-[#68736B] hover:text-[#15803D] active:text-[#15803D] transition-colors leading-tight text-center"
              >
                Privacy Policy
              </Link>
              <a
                href="https://support.subhanh.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center min-h-[44px] py-1 text-[#68736B] hover:text-[#15803D] active:text-[#15803D] transition-colors leading-tight text-center"
              >
                Contact
              </a>
            </div>
          </div>
        </div>

        {/* Centered Brand Logo & Title (Matches example's prominent brand illustration) */}
        <div className="pt-2">
          <Link
            href="/"
            onClick={handleScrollTop}
            className="inline-flex flex-col items-center gap-1.5 group cursor-pointer"
            aria-label="LootDrop Home"
          >
            <Image
              src="/logo.png"
              alt="LootOps Logo"
              width={48}
              height={48}
              className="w-12 h-12 object-contain rounded-2xl group-hover:scale-105 transition-transform shadow-2xs"
            />
            <span className="font-black text-2xl text-[#17211B] tracking-tight group-hover:text-[#15803D] transition-colors">
              LootDrop
            </span>
          </Link>
        </div>

        {/* Bottom Inline Links & Tagline (Matches example's pipe-separated bottom line) */}
        <div className="pt-4 border-t border-[#E5EAE5] space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#68736B]">
            <Link href="/privacy" className="hover:text-[#15803D] transition-colors font-medium min-h-[44px] inline-flex items-center">
              Privacy Policy
            </Link>
            <span className="text-[#CBD5E1]">|</span>
            <a href="mailto:hello@subhanh.com" className="hover:text-[#15803D] transition-colors font-medium min-h-[44px] inline-flex items-center">
              Contact
            </a>
            <span className="text-[#CBD5E1]">|</span>
            <span className="font-bold text-[#15803D] min-h-[44px] inline-flex items-center">
              Free games. Great deals.
            </span>
          </div>

          <p className="text-[11px] text-[#68736B]">
            &copy; {currentYear} LootOps. All rights reserved. • Built by{' '}
            <span className="font-semibold text-[#17211B]">S. Tech Studio</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
