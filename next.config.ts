import type { NextConfig } from "next";

// Sanitize NODE_OPTIONS to prevent Next.js build workers from receiving invalid flags (--r=)
if (process.env.NODE_OPTIONS) {
  const sanitized = process.env.NODE_OPTIONS.split(/\s+/)
    .filter(arg => !arg.startsWith('-r') && !arg.startsWith('--r') && !arg.includes('port-hijacker'))
    .join(' ')
    .trim();
  if (sanitized) {
    process.env.NODE_OPTIONS = sanitized;
  } else {
    delete process.env.NODE_OPTIONS;
  }
}

const securityHeaders = [
  // 1. Content Security Policy
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
      "style-src 'self' 'unsafe-inline' https:",
      "img-src 'self' data: blob: https:",
      "font-src 'self' https: data:",
      "connect-src 'self' https:",
      "media-src 'self' https:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https:",
      "frame-ancestors 'none'",
      "upgrade-insecure-requests",
    ].join('; '),
  },
  // 2. Clickjacking Defense
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  // 3. MIME-Sniffing Defense
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  // 4. Referrer Policy
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  // 5. Permissions Policy
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=(), payment=()',
  },
  // 6. Strict Transport Security (HSTS - 2 years + subdomains + preload)
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  // 7. XSS Protection for legacy browsers
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block',
  },
  // 8. Cross-Origin Opener Policy (allows safe external affiliate/claim outbound links)
  {
    key: 'Cross-Origin-Opener-Policy',
    value: 'same-origin-allow-popups',
  },
  // 9. Cross-Origin Resource Policy
  {
    key: 'Cross-Origin-Resource-Policy',
    value: 'cross-origin',
  },
];

// Do not cache an HTTPS-only policy for a local HTTP development server.
const responseSecurityHeaders = process.env.NODE_ENV === 'production'
  ? securityHeaders
  : securityHeaders.filter((header) => header.key !== 'Strict-Transport-Security');

const nextConfig: NextConfig = {
  poweredByHeader: false, // Removes 'x-powered-by: Next.js' information disclosure
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: responseSecurityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/about',
        destination: 'https://about.subhanh.com/',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
