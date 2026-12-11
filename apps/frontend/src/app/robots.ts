import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { SITE_URL } from '@/lib/seo';
export const dynamic = 'force-dynamic';
export default async function robots(): Promise<MetadataRoute.Robots> {
  const chai = (await headers()).get('host')?.split(':')[0] === 'chai.crabtile.com';
  const origin = chai ? 'https://chai.crabtile.com' : SITE_URL;
  const privatePaths = [
    'account',
    'checkout',
    'bag',
    'wishlist',
    'search',
    'order-success',
    'track-order',
  ];
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', ...privatePaths.map((path) => (chai ? `/${path}` : `/*/${path}`))],
    },
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
