import type { Metadata, Viewport } from 'next';

import './globals.css';

import { CurrencyProvider } from '@/lib/context/CurrencyContext';

import { AdminVisitorTracker } from '@/components/AdminVisitorTracker';



export const viewport: Viewport = {

  width: 'device-width',

  initialScale: 1,

  maximumScale: 5,

  themeColor: '#15803D',

};



export const metadata: Metadata = {

  title: 'LootOps | Free PC Games & Best Game Deals',

  description:

    'Discover free PC games, limited-time giveaways, and incredible PC game deals across Epic Games Store, Steam, GOG, and authorized digital stores.',

  keywords: [

    'free pc games',

    'LootOps',

    'epic games free',

    'steam giveaways',

    'pc game deals',

    'best pc discounts',

  ],

  authors: [{ name: 'S. Tech Studio' }, { name: 'LootOps' }],

  metadataBase: new URL('https://www.lootops.me'),

  alternates: {

    canonical: '/',

  },

  openGraph: {

    title: 'LootOps - Free PC Games & Best Game Deals',

    description: 'Discover free games, limited-time giveaways, and incredible PC deals.',

    url: 'https://www.lootops.me',

    siteName: 'LootOps',

    type: 'website',

  },

  icons: {

    icon: [

      { url: '/favicon.ico', sizes: '32x32' },

      { url: '/icon.png', sizes: '32x32', type: 'image/png' },

      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },

      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },

    ],

    apple: [

      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },

    ],

  },

  other: {

    'msvalidate.01': '6EB0377EFA86914729CD8CA0B46DE346',

  },

};



export default function RootLayout({

  children,

}: {

  children: React.ReactNode;

}) {

  return (

    <html lang="en" suppressHydrationWarning className="h-full antialiased">

      <head>

        {/* Critical Preconnects (Strictly <= 4 origins to comply with Lighthouse audit) */}

        <link rel="preconnect" href="https://wsrv.nl" crossOrigin="anonymous" />

        <link rel="dns-prefetch" href="https://wsrv.nl" />

        <link rel="preconnect" href="https://cdn1.epicgames.com" crossOrigin="anonymous" />

        <link rel="dns-prefetch" href="https://cdn1.epicgames.com" />

        <link rel="dns-prefetch" href="https://www.gamerpower.com" />

        <link rel="dns-prefetch" href="https://shared.akamai.steamstatic.com" />

        <link rel="dns-prefetch" href="https://images.gog-statics.com" />

        <link rel="dns-prefetch" href="https://sttc.gamersgate.com" />
        {process.env.NEXT_PUBLIC_LOOTOPS_ANALYTICS === 'true' && (
          <>
            <link rel="dns-prefetch" href="https://server.subhanh.com" />
            <script src="https://server.subhanh.com/analytics/script.js?projectId=lootops" defer />
          </>
        )}



        <script

          dangerouslySetInnerHTML={{

            __html: `

              (function() {

                try {

                  var origSetAttr = Element.prototype.setAttribute;

                  Element.prototype.setAttribute = function(name, val) {

                    if (name === 'bis_skin_checked') return;

                    return origSetAttr.apply(this, arguments);

                  };

                  if (typeof document !== 'undefined') {

                    var scrubBis = function() {

                      try {

                        var els = document.querySelectorAll('[bis_skin_checked]');

                        for (var i = 0; i < els.length; i++) {

                          els[i].removeAttribute('bis_skin_checked');

                        }

                      } catch (e) {}

                    };

                    scrubBis();

                    if (typeof MutationObserver !== 'undefined') {

                      var mo = new MutationObserver(function(muts) {

                        for (var i = 0; i < muts.length; i++) {

                          var m = muts[i];

                          if (m.type === 'attributes' && m.attributeName === 'bis_skin_checked') {

                            m.target.removeAttribute('bis_skin_checked');

                          }

                        }

                      });

                      mo.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['bis_skin_checked'] });

                    }

                  }

                } catch (e) {}



                try {

                  var origConsoleError = console.error;

                  console.error = function() {

                    var combined = '';

                    for (var i = 0; i < arguments.length; i++) {

                      combined += ' ' + String(arguments[i] && arguments[i].message ? arguments[i].message : arguments[i]);

                    }

                    if (combined.indexOf('bis_skin_checked') !== -1) {

                      return;

                    }

                    return origConsoleError.apply(console, arguments);

                  };

                } catch (e) {}



                function isExtensionError(f, s, m) {

                  var str = (f || '') + ' ' + (s || '') + ' ' + (m || '');

                  return str.indexOf('chrome-extension://') !== -1 ||

                         str.indexOf('moz-extension://') !== -1 ||

                         str.indexOf('safari-extension://') !== -1 ||

                         str.indexOf('eppiocemhmnlbhjplcgkofciiegomcon') !== -1 ||

                         str.indexOf('M_ID') !== -1;

                }

                window.addEventListener('error', function(e) {

                  if (isExtensionError(e.filename, e.error && e.error.stack, e.message)) {

                    e.stopImmediatePropagation();

                    e.preventDefault();

                    return true;

                  }

                }, true);

                window.addEventListener('unhandledrejection', function(e) {

                  var s = (e.reason && e.reason.stack) || String(e.reason || '');

                  if (isExtensionError('', s, '')) {

                    e.stopImmediatePropagation();

                    e.preventDefault();

                    return true;

                  }

                }, true);

              })();

            `,

          }}

        />

      </head>

      <body suppressHydrationWarning className="min-h-full flex flex-col bg-[#F6F8F5] text-[#17211B]">

        <CurrencyProvider>

          <AdminVisitorTracker />

          {children}

        </CurrencyProvider>

      </body>

    </html>

  );

}

