import { PolicyPage } from '@/components/policies/PolicyPage';
import { POLICY_TITLES } from '@/lib/policies';
import { getStore, pageMetadata } from '@/lib/seo';
import { notFound } from 'next/navigation';
import type { Page, Store } from '@repo/types';
import { api } from '@/lib/api';
import { PublishedPageContent } from '@/components/pages/PublishedPageContent';

type StorePageProps = {
  params: Promise<{ storeSlug: string; pageSlug: string }>;
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }: StorePageProps) {
  const { storeSlug, pageSlug } = await params;
  const store = await getStore(storeSlug).catch(() => null);
  if (!store) return { title: 'Page not found', robots: { index: false } };
  const page = await api.get<Page>(`/stores/${store._id}/pages/slug/${pageSlug}`).catch(() => null);
  return pageMetadata(
    page?.metaTitle || page?.title || POLICY_TITLES[pageSlug] || 'Page not found',
    page?.metaDescription ||
      page?.description ||
      `${POLICY_TITLES[pageSlug] || 'Information'} from ${store.name}.`,
    `/${storeSlug}/${pageSlug}`
  );
}

export default async function PublishedStorePage({ params }: StorePageProps) {
  const { storeSlug, pageSlug } = await params;
  const store = await api.get<Store>(`/stores/slug/${storeSlug}`).catch(() => null);
  if (!store) notFound();

  const page = await api.get<Page>(`/stores/${store._id}/pages/slug/${pageSlug}`).catch(() => null);
  if (page && !page.sections.length && POLICY_TITLES[pageSlug])
    return <PolicyPage slug={pageSlug} settings={store.commerce} storeSlug={storeSlug} />;
  if (!page) notFound();

  return <PublishedPageContent store={store} page={page} />;
}
