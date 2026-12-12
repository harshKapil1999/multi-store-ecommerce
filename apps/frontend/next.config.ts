/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  async headers() {
    const security = { source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
      { key: 'Content-Security-Policy', value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'" },
    ] };
    const anonymousHtml = [
      { type: 'header' as const, key: 'authorization' },
      { type: 'header' as const, key: 'cookie' },
      { type: 'header' as const, key: 'rsc' },
      { type: 'query' as const, key: '_rsc' },
    ];
    const storefrontCache = [
      { key: 'Vercel-CDN-Cache-Control', value: 'public, s-maxage=30, stale-while-revalidate=120' },
    ];
    return [
      security,
      { source: '/', missing: anonymousHtml, headers: storefrontCache },
      { source: '/:storeSlug', missing: anonymousHtml, headers: storefrontCache },
      { source: '/:storeSlug/products', missing: anonymousHtml, headers: storefrontCache },
      { source: '/:storeSlug/category/:categorySlug', missing: anonymousHtml, headers: storefrontCache },
      { source: '/:storeSlug/product/:productSlug', missing: anonymousHtml, headers: storefrontCache },
    ];
  },
  transpilePackages: ['@repo/ui', '@repo/utils', '@repo/types'],
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 3600,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
