import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '../src/proxy';

describe('HTTP to HTTPS Redirection Proxy', () => {
  it('redirects HTTP requests to HTTPS with 301 status', () => {
    const req = new NextRequest('http://www.lootops.me/free-games?sort=newest', {
      headers: {
        'x-forwarded-proto': 'http',
        'host': 'www.lootops.me',
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://www.lootops.me/free-games?sort=newest');
  });

  it('redirects Cloudflare HTTP cf-visitor to HTTPS with 301 status', () => {
    const req = new NextRequest('http://lootops.me/deals', {
      headers: {
        'cf-visitor': '{"scheme":"http"}',
        'host': 'lootops.me',
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://www.lootops.me/deals');
  });

  it('allows HTTPS requests through without redirecting', () => {
    const req = new NextRequest('https://www.lootops.me/', {
      headers: {
        'x-forwarded-proto': 'https',
        'cf-visitor': '{"scheme":"https"}',
        'host': 'www.lootops.me',
      },
    });

    const res = proxy(req);
    // NextResponse.next() produces status 200 and no location header
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });

  it('allows standard requests without proxy headers through', () => {
    const req = new NextRequest('http://localhost:3000/');
    const res = proxy(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });
});

