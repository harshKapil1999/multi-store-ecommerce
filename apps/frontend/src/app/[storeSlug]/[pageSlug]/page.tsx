import { PolicyPage } from '@/components/policies/PolicyPage';
import { POLICY_TITLES } from '@/lib/policies';
import { getStore, pageMetadata } from '@/lib/seo';
import { notFound } from 'next/navigation';
import type { Page } from '@repo/types';
import { api } from '@/lib/api';
import { PublishedPageContent } from '@/components/pages/PublishedPageContent';

type StorePageProps = {
  params: Promise<{ storeSlug: string; pageSlug: string }>;
};

export const revalidate = 30;

export async function generateMetadata({ params }: StorePageProps) {
  const { storeSlug, pageSlug } = await params;
  const store = await getStore(storeSlug).catch(() => null);
  if (!store) return { title: 'Page not found', robots: { index: false } };
  const page = await api
    .get<Page>(`/stores/${store._id}/pages/slug/${encodeURIComponent(pageSlug)}`)
    .catch(() => null);
  if (!page && !POLICY_TITLES[pageSlug]) {
    return { title: 'Page not found', robots: { index: false } };
  }
  return pageMetadata(
    page?.metaTitle || `${page?.title || POLICY_TITLES[pageSlug]} | ${store.name}`,
    page?.metaDescription ||
      page?.description ||
      `${POLICY_TITLES[pageSlug] || 'Information'} from ${store.name}.`,
    `/${storeSlug}/${pageSlug}`,
    store.seo?.image || store.logo,
    store.name
  );
}

export default async function PublishedStorePage({ params }: StorePageProps) {
  const { storeSlug, pageSlug } = await params;
  const store = await getStore(storeSlug).catch((error) => {
    if (error.status === 404 || error.status === 403) notFound();
    throw error;
  });

  const page = await api
    .get<Page>(`/stores/${store._id}/pages/slug/${encodeURIComponent(pageSlug)}`)
    .catch(() => null);
  if ((!page || !page.sections.length) && POLICY_TITLES[pageSlug]) {
    return <PolicyPage slug={pageSlug} settings={store.commerce} storeSlug={storeSlug} />;
  }
  if (!page) notFound();

  return <PublishedPageContent store={store} page={page} />;
}
