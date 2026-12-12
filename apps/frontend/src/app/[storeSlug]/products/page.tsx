import { CatalogPage, type CatalogQuery } from '@/components/shop/CatalogPage';
import { getStore, pageMetadata } from '@/lib/seo';

export const revalidate = 30;

type Props = { params: Promise<{ storeSlug: string }>; searchParams: Promise<CatalogQuery> };

export async function generateMetadata({ params, searchParams }: Props) {
  const { storeSlug } = await params;
  const store = await getStore(storeSlug).catch(() => null);
  if (!store) return { title: 'Store not found', robots: { index: false } };
  const query = await searchParams;
  return {
    ...pageMetadata(
      `Shop ${store.name}`,
      store.description || `Browse products at ${store.name}.`,
      `/${storeSlug}/products${Number(query.page) > 1 ? `?page=${Number(query.page)}` : ''}`,
      store.seo?.image || store.logo,
      store.name
    ),
    ...(query.sort || query.minPrice || query.maxPrice || query.packSize
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { storeSlug } = await params;
  return <CatalogPage storeSlug={storeSlug} query={await searchParams} />;
}
