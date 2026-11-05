import { describe, it, expect } from 'vitest';
import { optimizeImageUrl } from '@/lib/cdn';

describe('CDN Image Delivery Optimization', () => {
  it('handles empty or missing URLs gracefully', () => {
    expect(optimizeImageUrl('')).toBe('');
    expect(optimizeImageUrl('   ')).toBe('');
  });

  it('routes gamerpower images through edge CDN with WebP and width resizing', () => {
    const original = 'https://www.gamerpower.com/offers/1b/6ae7cab593610.jpg';
    const optimized = optimizeImageUrl(original, 384);
    expect(optimized).toContain('https://wsrv.nl/?url=');
    expect(optimized).toContain('w=384');
    expect(optimized).toContain('output=webp');
  });

  it('preserves native Epic Games Akamai CDN query params', () => {
    const epicUrl = 'https://cdn1.epicgames.com/spt-assets/sorry-were-closed.png';
    const optimized = optimizeImageUrl(epicUrl, 640);
    expect(optimized).toBe('https://cdn1.epicgames.com/spt-assets/sorry-were-closed.png?w=640&resize=1');
  });

  it('does not re-wrap existing wsrv.nl URLs', () => {
    const wsrv = 'https://wsrv.nl/?url=https%3A%2F%2Fexample.com%2Fimage.jpg&w=384&output=webp&q=80';
    expect(optimizeImageUrl(wsrv, 384)).toBe(wsrv);
  });
});

