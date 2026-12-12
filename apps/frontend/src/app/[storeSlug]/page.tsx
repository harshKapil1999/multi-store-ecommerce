import type { Page, Product, CategoryWithChildren } from '@repo/types';
import { notFound } from 'next/navigation';
import { PublishedPageContent } from '@/components/pages/PublishedPageContent';
import { StoreSections } from '@/components/home/StoreSections';
import { api } from '@/lib/api';
import { getStore } from '@/lib/seo';
import { sectionAssets } from '@/lib/section-assets';
export const revalidate = 30;
export default async function StorePage({ params }: { params: Promise<{ storeSlug: string }> }) {
  const { storeSlug } = await params;
  const store = await getStore(storeSlug).catch((error) => {
    if (error.status === 404 || error.status === 403) notFound();
    throw error;
  });
  const sections = store.homeSections || [];
  const catalogPromise = api
    .get<{ data: Product[] }>(`/stores/${store._id}/products?limit=24&sortBy=createdAt&sortOrder=desc`)
    .then((result) => result.data || []);

  const [homePage, assets, categories] = await Promise.all([
    api.get<Page>(`/stores/${store._id}/pages/home`).catch((error) => {
      if (error.status === 404) return null;
      throw error;
    }),
    sectionAssets(store._id, sections, catalogPromise),
    api.get<CategoryWithChildren[]>(`/stores/${store._id}/categories/tree`),
  ]);

  if (homePage) return <PublishedPageContent store={store} page={homePage} />;

  return (
    <StoreSections
      store={store}
      sections={sections}
      products={assets.products}
      categories={categories}
      billboards={assets.billboards}
    />
  );
}
