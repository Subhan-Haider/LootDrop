import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/free-games', '/best-free-pc-games', '/free-steam-games', '/deals', '/discord-alerts', '/about', '/privacy']
    .map(path => ({ url: 'https://www.lootops.me' + path }));
}
