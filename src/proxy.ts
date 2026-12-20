import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Next.js 16 Edge Proxy (Middleware)
 * 
 * Enforces automatic HTTP -> HTTPS redirection in production.
 * When traffic is proxied through Cloudflare, reverse proxies, or CDNs,
 * the incoming protocol is passed via the `x-forwarded-proto` or `cf-visitor` header.
 * Local development remains on HTTP so localhost never redirects to an unsupported TLS endpoint.
 */
export function proxy(request: NextRequest) {
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const cfVisitor = request.headers.get('cf-visitor');
  const isHttp = forwardedProto === 'http' || (cfVisitor ? cfVisitor.includes('"scheme":"http"') : false);
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  const hostname = (host.startsWith('[') ? host.slice(1, host.indexOf(']')) : host.split(':')[0]).toLowerCase();
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';

  const pathname = request.nextUrl.pathname;
  const isStaticAsset = /\.(png|jpg|jpeg|gif|webp|svg|ico|css|js|woff|woff2|ttf|eot)$/i.test(pathname);
  if (hostname === 'lootops.me') {
    return NextResponse.redirect(new URL(pathname + request.nextUrl.search, 'https://www.lootops.me'), 301);
  }
  if (isStaticAsset) {
    return NextResponse.next();
  }

  if (isHttp && !isLocalHost) {
    const redirectHost = host || 'www.lootops.me';
    const httpsUrl = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${redirectHost}`);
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

