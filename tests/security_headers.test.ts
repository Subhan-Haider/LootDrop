import { describe, it, expect } from 'vitest';
import nextConfig from '../next.config';

describe('HTTP Security Headers Configuration', () => {
  it('disables poweredByHeader to eliminate X-Powered-By info disclosure', () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it('declares comprehensive security headers for all routes', async () => {
    expect(typeof nextConfig.headers).toBe('function');
    const headerConfigs = await nextConfig.headers!();
    expect(headerConfigs.length).toBeGreaterThan(0);

    const rootRule = headerConfigs.find(h => h.source === '/(.*)');
    expect(rootRule).toBeDefined();

    const headersMap = new Map<string, string>();
    for (const h of rootRule!.headers) {
      headersMap.set(h.key.toLowerCase(), h.value);
    }

    // A+ Security Headers Checks
    expect(headersMap.has('content-security-policy')).toBe(true);
    expect(headersMap.get('content-security-policy')).toContain("default-src 'self'");
    expect(headersMap.get('content-security-policy')).toContain('upgrade-insecure-requests');

    expect(headersMap.get('x-frame-options')).toBe('DENY');
    expect(headersMap.get('x-content-type-options')).toBe('nosniff');
    expect(headersMap.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(headersMap.get('permissions-policy')).toContain('camera=()');
    expect(headersMap.get('strict-transport-security')).toContain('max-age=63072000');
    expect(headersMap.get('strict-transport-security')).toContain('includeSubDomains');
    expect(headersMap.get('strict-transport-security')).toContain('preload');
    expect(headersMap.get('x-xss-protection')).toBe('1; mode=block');
    expect(headersMap.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups');
    expect(headersMap.get('cross-origin-resource-policy')).toBe('cross-origin');
  });
});

