import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: '/api/' },
      { userAgent: ['Amazonbot', 'Applebot-Extended', 'Bytespider', 'CCBot', 'ClaudeBot', 'Claude-Web', 'Diffbot', 'FacebookBot', 'Google-Extended', 'GPTBot', 'meta-externalagent', 'omgili', 'PerplexityBot', 'cohere-ai', 'MistralAI-Training'], disallow: '/' },
    ],
    sitemap: 'https://www.lootops.me/sitemap.xml',
  };
}
