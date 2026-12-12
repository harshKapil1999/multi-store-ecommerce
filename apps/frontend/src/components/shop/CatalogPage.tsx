import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Product, CategoryWithChildren, PaginatedResponse } from '@repo/types';
import { api } from '@/lib/api';
import { getStore } from '@/lib/seo';
import { ProductGrid } from './ProductGrid';
import { FilterSidebar } from './FilterSidebar';
import { CatalogControls } from './CatalogControls';
import { Pagination } from './Pagination';
import { StoreSections } from '@/components/home/StoreSections';
import { sectionAssets } from '@/lib/section-assets';
import { defaultCatalogSections } from '@repo/types';
export type CatalogQuery = {
  page?: string;
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
  packSize?: string;
};
export async function CatalogPage({
  storeSlug,
  categorySlug,
  query,
}: {
  storeSlug: string;
  categorySlug?: string;
  query: CatalogQuery;
}) {
  const store = await getStore(storeSlug).catch((error) => {
    if (error.status === 404 || error.status === 403) notFound();
    throw error;
  });
  const category = categorySlug
    ? await api
        .get<CategoryWithChildren>(
          `/stores/${store._id}/categories/slug/${encodeURIComponent(categorySlug)}`
        )
        .catch((error) => {
          if (error.status === 404) notFound();
          throw error;
        })
    : undefined;
  const page = Math.max(1, Math.floor(Number(query.page) || 1));
  const sort = (
    {
      'price-asc': ['sellingPrice', 'asc'],
      'price-desc': ['sellingPrice', 'desc'],
      name: ['name', 'asc'],
    } as Record<string, string[]>
  )[query.sort || ''] || ['createdAt', 'desc'];
  const params = new URLSearchParams({
    page: String(page),
    limit: '24',
    sortBy: sort[0],
    sortOrder: sort[1],
  });
  if (category) params.set('category', category._id);
  for (const key of ['minPrice', 'maxPrice'] as const)
    if (query[key] !== undefined && Number.isFinite(Number(query[key])) && Number(query[key]) >= 0)
      params.set(key, query[key]!);
  if (query.packSize) params.set('packSize', query.packSize);
  const facetParams = new URLSearchParams();
  if (category) facetParams.set('category', category._id);
  if (query.packSize) facetParams.set('packSize', query.packSize);
  const path = `/${storeSlug}${categorySlug ? `/category/${categorySlug}` : '/products'}`;
  const sections = category
    ? (category.pageSections ??
      defaultCatalogSections(
        category.name,
        category.description,
        (category.billboards || []).map((banner) => banner._id)
      ))
    : (store.catalogSections ?? defaultCatalogSections('All products'));

  const resultPromise = api.get<PaginatedResponse<Product>>(`/stores/${store._id}/products?${params}`);
  const [result, categories, facets, assets] = await Promise.all([
    resultPromise,
    api.get<CategoryWithChildren[]>(`/stores/${store._id}/categories/tree`),
    api.get<{ price: { min: number | null; max: number | null }; packSizes: string[] }>(
      `/stores/${store._id}/products/facets?${facetParams}`
    ),
    sectionAssets(
      store._id,
      sections,
      resultPromise.then((res) => res.data || [])
    ),
  ]);

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mx-auto flex max-w-7xl gap-2 px-5 pt-8 text-sm text-gray-500 md:px-8"
      >
        <Link href={`/${storeSlug}`}>{store.name}</Link>
        <span>/</span>
        <span>{category?.name || 'All products'}</span>
      </nav>
      <StoreSections
        store={store}
        sections={sections}
        products={assets.products}
        categories={categories}
        billboards={assets.billboards}
        catalog={(section) => (
          <div className="mx-auto max-w-7xl px-5 py-8 md:px-8">
            <div className="flex flex-col gap-8 lg:flex-row">
              {section.showFilters !== false && (
                <Suspense fallback={null}>
                  <FilterSidebar
                    categories={categories}
                    storeSlug={storeSlug}
                    activeCategoryId={category?.slug}
                    priceBounds={facets.price}
                    packSizes={facets.packSizes}
                  />
                </Suspense>
              )}
              <div className="min-w-0 flex-1">
                <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
                  {section.showProductCount !== false && (
                    <p className="text-sm text-gray-500">
                      {result.total} product{result.total === 1 ? '' : 's'}
                    </p>
                  )}
                  {section.showSorting !== false && (
                    <Suspense fallback={null}>
                      <CatalogControls />
                    </Suspense>
                  )}
                </div>
                {result.data.length ? (
                  <ProductGrid products={result.data} storeSlug={storeSlug} />
                ) : (
                  <div className="rounded-xl bg-gray-50 px-6 py-16 text-center dark:bg-white/5">
                    <h2 className="text-xl font-semibold">No products found</h2>
                    <p className="mt-2 text-sm text-gray-500">
                      Try another collection or clear your filters.
                    </p>
                    <Link href={`/${storeSlug}/products`} className="mt-6 inline-block underline">
                      Browse all products
                    </Link>
                  </div>
                )}
                <Pagination
                  page={page}
                  totalPages={result.totalPages}
                  basePath={path}
                  query={query}
                />
              </div>
            </div>
          </div>
        )}
      />
    </>
  );
}
