import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Next.js 16 Edge Proxy (Middleware)
 * 
 * Enforces automatic HTTP -> HTTPS redirection.
 * When traffic is proxied through Cloudflare, reverse proxies, or CDNs,
 * the incoming protocol is passed via the `x-forwarded-proto` or `cf-visitor` header.
 * If HTTP is detected, a 301 Moved Permanently redirect to HTTPS is returned.
 */
export function proxy(request: NextRequest) {
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const cfVisitor = request.headers.get('cf-visitor');
  const isHttp = forwardedProto === 'http' || (cfVisitor ? cfVisitor.includes('"scheme":"http"') : false);

  if (isHttp) {
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || 'www.lootops.me';
    const httpsUrl = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${host}`);
    return NextResponse.redirect(httpsUrl, 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon)
     * - robots.txt, sitemap.xml
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
};

