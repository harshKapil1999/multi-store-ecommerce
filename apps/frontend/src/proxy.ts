import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  if (request.nextUrl.hostname !== 'chai.crabtile.com') return NextResponse.next();
  const url = request.nextUrl.clone();
  if (url.pathname === '/chai' || url.pathname.startsWith('/chai/')) {
    url.pathname = url.pathname.slice(5) || '/';
    return NextResponse.redirect(url, 308);
  }
  if (url.pathname === '/robots.txt' || url.pathname === '/sitemap.xml') return NextResponse.next();
  url.pathname = `/chai${url.pathname === '/' ? '' : url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: [
    '/((?!_next/|api/|chai/.*\\.(?:jpg|png|webp|svg)|.*\\.(?:ico|svg|jpg|png|webp|woff2)).*)',
  ],
};
