/**
 * CDN image optimization utility.
 * Routes external storefront images (GamerPower, Steam, etc.) through edge CDN (Cloudflare-backed wsrv.nl)
 * to automatically resize to the card dimensions and deliver modern WebP format
 * WITHOUT storing or caching any image files on our local server.
 */
export function optimizeImageUrl(url: string, width = 384): string {
  if (!url || typeof url !== 'string') return '';

  const trimmed = url.trim();
  if (!trimmed) return '';

  // Avoid re-wrapping if already routed through wsrv.nl
  if (trimmed.includes('wsrv.nl')) return trimmed;

  // Epic Games Store Akamai CDN already supports native query resizing
  if (trimmed.includes('cdn1.epicgames.com')) {
    if (!trimmed.includes('w=')) {
      return `${trimmed}${trimmed.includes('?') ? '&' : '?'}w=${width}&resize=1`;
    }
    return trimmed;
  }

  // Route third-party & GamerPower images through Cloudflare-backed edge CDN
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return `https://wsrv.nl/?url=${encodeURIComponent(trimmed)}&w=${width}&output=webp&q=80`;
  }

  return trimmed;
}

