import type { Page, Product, CategoryWithChildren } from '@repo/types';
import { notFound } from 'next/navigation';
import { PublishedPageContent } from '@/components/pages/PublishedPageContent';
import { StoreSections } from '@/components/home/StoreSections';
import { api } from '@/lib/api';
import { getStore } from '@/lib/seo';
import { sectionAssets } from '@/lib/section-assets';
export const dynamic = 'force-dynamic';
export const revalidate = 0;
export default async function StorePage({ params }: { params: Promise<{ storeSlug: string }> }) {
  const { storeSlug } = await params;
  const store = await getStore(storeSlug).catch((error) => {
    if (error.status === 404 || error.status === 403) notFound();
    throw error;
  });
  const homePage = await api.get<Page>(`/stores/${store._id}/pages/home`).catch((error) => {
    if (error.status === 404) return null;
    throw error;
  });
  if (homePage) return <PublishedPageContent store={store} page={homePage} />;
  const sections = store.homeSections || [];
  const catalog = api.get<{ data: Product[] }>(
    `/stores/${store._id}/products?limit=100&sortBy=createdAt&sortOrder=desc`
  ).then((result) => result.data || []);
  const [assets, categories] = await Promise.all([
    sectionAssets(store._id, sections, catalog),
    api.get<CategoryWithChildren[]>(`/stores/${store._id}/categories/tree`),
  ]);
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
