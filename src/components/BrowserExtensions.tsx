import React from 'react';
import { ExternalLink } from 'lucide-react';

interface BrowserCardProps {
  name: string;
  store: string;
  description: string;
  buttonLabel: string;
  url: string;
  icon: React.ReactNode;
  accentColor: string;
}

function ChromeLogo() {
  return (
    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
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

function FirefoxLogo() {
  return (
    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M8.824 7.287c.008 0 .004 0 0 0zm-2.8-1.4c.006 0 .003 0 0 0zm16.754 2.161c-.505-1.215-1.53-2.528-2.333-2.943.654 1.283 1.033 2.57 1.177 3.53l.002.02c-1.314-3.278-3.544-4.6-5.366-7.477-.091-.147-.184-.292-.273-.446a3.545 3.545 0 01-.13-.24 2.118 2.118 0 01-.172-.46.03.03 0 00-.027-.03.038.038 0 00-.021 0l-.006.001a.037.037 0 00-.01.005L15.624 0c-2.585 1.515-3.657 4.168-3.932 5.856a6.197 6.197 0 00-2.305.587.297.297 0 00-.147.37c.057.162.24.24.396.17a5.622 5.622 0 012.008-.523l.067-.005a5.847 5.847 0 011.957.222l.095.03a5.816 5.816 0 01.616.228c.08.036.16.073.238.112l.107.055a5.835 5.835 0 01.368.211 5.953 5.953 0 012.034 2.104c-.62-.437-1.733-.868-2.803-.681 4.183 2.09 3.06 9.292-2.737 9.02a5.164 5.164 0 01-1.513-.292 4.42 4.42 0 01-.538-.232c-1.42-.735-2.593-2.121-2.74-3.806 0 0 .537-2 3.845-2 .357 0 1.38-.998 1.398-1.287-.005-.095-2.029-.9-2.817-1.677-.422-.416-.622-.616-.8-.767a3.47 3.47 0 00-.301-.227 5.388 5.388 0 01-.032-2.842c-1.195.544-2.124 1.403-2.8 2.163h-.006c-.46-.584-.428-2.51-.402-2.913-.006-.025-.343.176-.389.206-.406.29-.787.616-1.136.974-.397.403-.76.839-1.085 1.303a9.816 9.816 0 00-1.562 3.52c-.003.013-.11.487-.19 1.073-.013.09-.026.181-.037.272a7.8 7.8 0 00-.069.667l-.002.034-.023.387-.001.06C.386 18.795 5.593 24 12.016 24c5.752 0 10.527-4.176 11.463-9.661.02-.149.035-.298.052-.448.232-1.994-.025-4.09-.753-5.844z"
        fill="url(#firefox-gradient)"
      />
      <defs>
        <linearGradient id="firefox-gradient" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF9400" />
          <stop offset="0.5" stopColor="#FF3B30" />
          <stop offset="1" stopColor="#9059FF" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function EdgeLogo() {
  return (
    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M21.86 17.86q.14 0 .25.12.1.13.1.25t-.11.33l-.32.46-.43.53-.44.5q-.21.25-.38.42l-.22.23q-.58.53-1.34 1.04-.76.51-1.6.91-.86.4-1.74.64t-1.67.24q-.9 0-1.69-.28-.8-.28-1.48-.78-.68-.5-1.22-1.17-.53-.66-.92-1.44-.38-.77-.58-1.6-.2-.83-.2-1.67 0-1 .32-1.96.33-.97.87-1.8.14.95.55 1.77.41.82 1.02 1.5.6.68 1.38 1.21.78.54 1.64.9.86.36 1.77.56.92.2 1.8.2 1.12 0 2.18-.24 1.06-.23 2.06-.72l.2-.1.2-.05zm-15.5-1.27q0 1.1.27 2.15.27 1.06.78 2.03.51.96 1.24 1.77.74.82 1.66 1.4-1.47-.2-2.8-.74-1.33-.55-2.48-1.37-1.15-.83-2.08-1.9-.92-1.07-1.58-2.33T.36 14.94Q0 13.54 0 12.06q0-.81.32-1.49.31-.68.83-1.23.53-.55 1.2-.96.66-.4 1.35-.66.74-.27 1.5-.39.78-.12 1.55-.12.7 0 1.42.1.72.12 1.4.35.68.23 1.32.57.63.35 1.16.83-.35 0-.7.07-.33.07-.65.23v-.02q-.63.28-1.2.74-.57.46-1.05 1.04-.48.58-.87 1.26-.38.67-.65 1.39-.27.71-.42 1.44-.15.72-.15 1.38zM11.96.06q1.7 0 3.33.39 1.63.38 3.07 1.15 1.43.77 2.62 1.93 1.18 1.16 1.98 2.7.49.94.76 1.96.28 1 .28 2.08 0 .89-.23 1.7-.24.8-.69 1.48-.45.68-1.1 1.22-.64.53-1.45.88-.54.24-1.11.36-.58.13-1.16.13-.42 0-.97-.03-.54-.03-1.1-.12-.55-.1-1.05-.28-.5-.19-.84-.5-.12-.09-.23-.24-.1-.16-.1-.33 0-.15.16-.35.16-.2.35-.5.2-.28.36-.68.16-.4.16-.95 0-1.06-.4-1.96-.4-.91-1.06-1.64-.66-.74-1.52-1.28-.86-.55-1.79-.89-.84-.3-1.72-.44-.87-.14-1.76-.14-1.55 0-3.06.45T.94 7.55q.71-1.74 1.81-3.13 1.1-1.38 2.52-2.35Q6.68 1.1 8.37.58q1.7-.52 3.58-.52Z"
        fill="url(#edge-gradient)"
      />
      <defs>
        <linearGradient id="edge-gradient" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0078D7" />
          <stop offset="0.6" stopColor="#00BCF2" />
          <stop offset="1" stopColor="#00B294" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const EXTENSIONS = [
  {
    name: 'Google Chrome',
    store: 'Chrome Web Store',
    description: 'Instant alerts directly in Chrome whenever a new 100% free PC game goes live.',
    buttonLabel: 'Add to Chrome',
    url: 'https://chromewebstore.google.com/detail/fbapdcgkainjgpgmopmgofaiieamenmi?utm_source=item-share-cb',
    icon: <ChromeLogo />,
    accentColor: '#EA4335',
  },
  {
    name: 'Mozilla Firefox',
    store: 'Firefox Add-ons',
    description: 'Track Epic Games and Steam giveaways seamlessly with native Firefox notifications.',
    buttonLabel: 'Get Firefox Extension',
    url: 'https://addons.mozilla.org/en-US/firefox/addon/lootops-epic-steam-games/',
    icon: <FirefoxLogo />,
    accentColor: '#FF7139',
  },
  {
    name: 'Microsoft Edge',
    store: 'Microsoft Edge Add-ons',
    description: 'Lightweight background notifications for Edge so you never miss limited-time deals.',
    buttonLabel: 'Get for Edge',
    url: 'https://microsoftedge.microsoft.com/addons/detail/lootops-epic-steam-gam/lfgnmjjplgmbkbcbinoioclbmjkbejoe',
    icon: <EdgeLogo />,
    accentColor: '#0078D7',
  },
];

export function BrowserExtensionsSection() {
  return (
    <section
      id="browser-extensions"
      className="hidden md:block scroll-mt-12 rounded-xl sm:rounded-2xl bg-gradient-to-b from-[#F0FDF4]/80 via-white to-white border border-[#BBF7D0] p-4 sm:p-10 shadow-xs"
      aria-labelledby="browser-extensions-title"
    >
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2.5 sm:space-y-3 mb-6 sm:mb-10">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#DCFCE7] text-[#166534] border border-[#BBF7D0]">
          Browser Extension
        </div>
        <h2
          id="browser-extensions-title"
          className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#17211B] tracking-tight"
        >
          Never Miss a Free Game
        </h2>
        <p className="text-sm sm:text-base text-[#68736B] leading-relaxed">
          Get notified about free games and limited-time giveaways on Epic Games and Steam.
        </p>
      </div>

      {/* 3 Browser Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {EXTENSIONS.map(ext => (
          <article
            key={ext.name}
            className="flex flex-col justify-between bg-white rounded-xl border border-[#E5EAE5] p-5 sm:p-6 shadow-xs hover:border-[#22C55E]/60 hover:shadow-md transition-all duration-200 group"
          >
            <div className="space-y-3.5 sm:space-y-4">
              {/* Header with Icon and Name */}
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#F8FAF8] border border-[#E5EAE5] flex items-center justify-center p-2 group-hover:scale-105 transition-transform shrink-0">
                  {ext.icon}
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#17211B]">
                    {ext.name}
                  </h3>
                  <span className="text-xs text-[#68736B] font-medium">
                    {ext.store}
                  </span>
                </div>
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm text-[#68736B] leading-relaxed">
                {ext.description}
              </p>
            </div>

            {/* Installation Action Button */}
            <div className="pt-5 sm:pt-6 mt-2 border-t border-[#E5EAE5]">
              <a
                href={ext.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] py-2.5 px-4 rounded-lg font-bold text-xs sm:text-sm bg-[#15803D] hover:bg-[#166534] text-white shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] active:scale-[0.98]"
                aria-label={`${ext.buttonLabel} from ${ext.store}`}
              >
                <span>{ext.buttonLabel}</span>
                <ExternalLink className="w-4 h-4 opacity-80 group-hover:opacity-100" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
