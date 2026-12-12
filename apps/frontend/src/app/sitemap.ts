import { headers } from 'next/headers';
import type { MetadataRoute } from 'next';
import type { Store, Product, CategoryWithChildren, Page, PaginatedResponse } from '@repo/types';
import { api } from '@/lib/api';
import { absoluteUrl, SITE_URL } from '@/lib/seo';
import { POLICY_TITLES } from '@/lib/policies';

export const dynamic = 'force-dynamic';

async function buildStoreSitemapEntries(store: Store): Promise<MetadataRoute.Sitemap> {
  const storeEntries: MetadataRoute.Sitemap = [
    { url: absoluteUrl(`/${store.slug}`), lastModified: store.updatedAt },
    { url: absoluteUrl(`/${store.slug}/products`) },
  ];

  const [categories, pages, firstProducts] = await Promise.all([
    api.get<CategoryWithChildren[]>(`/stores/${store._id}/categories/tree`).catch(() => []),
    api.get<Page[]>(`/stores/${store._id}/pages`).catch(() => []),
    api
      .get<PaginatedResponse<Product>>(`/stores/${store._id}/products?limit=100&page=1`)
      .catch(() => ({ data: [], total: 0, page: 1, limit: 100, totalPages: 1 })),
  ]);

  const visit = (items: CategoryWithChildren[]) =>
    items.forEach((category) => {
      storeEntries.push({
        url: absoluteUrl(`/${store.slug}/category/${category.slug}`),
        lastModified: category.updatedAt,
      });
      visit(category.children || []);
    });
  visit(categories);

  const pageSlugs = new Set<string>();
  pages.forEach((page) => {
    pageSlugs.add(page.slug);
    storeEntries.push({
      url: absoluteUrl(`/${store.slug}/${page.slug}`),
      lastModified: page.updatedAt,
    });
  });

  Object.keys(POLICY_TITLES)
    .filter((slug) => !pageSlugs.has(slug))
    .forEach((slug) => storeEntries.push({ url: absoluteUrl(`/${store.slug}/${slug}`) }));

  const addProducts = (items: Product[]) =>
    items.forEach((product) =>
      storeEntries.push({
        url: absoluteUrl(`/${store.slug}/product/${product.slug}`),
        lastModified: product.updatedAt,
        ...(product.featuredImage ? { images: [product.featuredImage] } : {}),
      })
    );

  addProducts(firstProducts.data || []);

  if (firstProducts.totalPages > 1) {
    const remainingPages = await Promise.all(
      Array.from({ length: firstProducts.totalPages - 1 }, (_, idx) =>
        api
          .get<PaginatedResponse<Product>>(`/stores/${store._id}/products?limit=100&page=${idx + 2}`)
          .catch(() => ({ data: [] as Product[] }))
      )
    );
    remainingPages.forEach((pageResult) => addProducts(pageResult.data || []));
  }

  return storeEntries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const chaiDomain = (await headers()).get('host')?.split(':')[0] === 'chai.crabtile.com';
  const hasSeparateChaiOrigin = Boolean(
    process.env.NEXT_PUBLIC_CHAI_SITE_URL &&
      !process.env.NEXT_PUBLIC_CHAI_SITE_URL.startsWith(SITE_URL)
  );
  const entries: MetadataRoute.Sitemap = chaiDomain ? [] : [{ url: absoluteUrl('/') }];
  if (!chaiDomain) {
    Object.keys(POLICY_TITLES).forEach((slug) => entries.push({ url: absoluteUrl(`/${slug}`) }));
  }

  const allStores: Store[] = [];
  let storePage = 1;
  let storePages = 1;
  do {
    const stores = await api.get<PaginatedResponse<Store>>(`/stores?limit=100&page=${storePage}`);
    storePages = stores.totalPages;
    allStores.push(...(stores.data || []));
    storePage++;
  } while (storePage <= storePages);

  const targetStores = allStores.filter((store) => {
    if (chaiDomain) return store.slug === 'chai';
    if (hasSeparateChaiOrigin && store.slug === 'chai') return false;
    return true;
  });

  // Process stores in bounded parallel batches of 5 to avoid overwhelming the backend
  for (let i = 0; i < targetStores.length; i += 5) {
    const batch = targetStores.slice(i, i + 5);
    const batchResults = await Promise.all(batch.map((store) => buildStoreSitemapEntries(store)));
    batchResults.forEach((storeEntries) => entries.push(...storeEntries));
  }

  return entries;
}
