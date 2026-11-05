import { MetadataRoute } from 'next';
import { headers } from 'next/headers';

export default async function robots(): Promise<MetadataRoute.Robots> {
  let host = 'www.lootops.me';

  try {
    const headerList = await headers();
    const reqHost = headerList.get('x-forwarded-host') || headerList.get('host');
    if (reqHost && (reqHost.includes('lootops.me') || reqHost.includes('lootops.subhanh.com') || reqHost.includes('subhanh.com'))) {
      host = reqHost;
    }
  } catch {
    host = process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//, '') || 'www.lootops.me';
  }

  const protocol = host.includes('localhost') ? 'http' : 'https';
  const baseUrl = `${protocol}://${host}`;

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: '/api/',
      },
      {
        userAgent: [
          'Amazonbot',
          'Applebot-Extended',
          'Bytespider',
          'CCBot',
          'ClaudeBot',
          'Claude-Web',
          'Diffbot',
          'FacebookBot',
          'Google-Extended',
          'GPTBot',
          'meta-externalagent',
          'omgili',
          'PerplexityBot',
          'cohere-ai',
          'MistralAI-Training',
        ],
        disallow: '/',
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
