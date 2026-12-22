import type { ReactNode } from 'react';
import Link from 'next/link';
import { storeHref } from '@repo/utils';
import type {
  Store,
  HomeSectionConfig,
  Billboard,
  CategoryWithChildren,
  Product,
} from '@repo/types';
import { ChaiHome } from './ChaiHome';
import { SanctuaryHome } from './SanctuaryHome';
import { HeroCarousel } from './HeroCarousel';
import { ProductGrid } from '@/components/shop/ProductGrid';
import { FeaturedCategories } from './FeaturedCategories';
import { ProductSpotlight } from './ProductSpotlight';
import { NewsletterSection } from './NewsletterSection';
export function StoreSections({
  store,
  sections,
  products,
  categories,
  billboards,
  catalog,
}: {
  store: Store;
  sections: HomeSectionConfig[];
  products: Product[];
  categories: CategoryWithChildren[];
  billboards: Billboard[];
  catalog?: (section: HomeSectionConfig) => ReactNode;
}) {
  const allCategories = (items: CategoryWithChildren[]): CategoryWithChildren[] =>
    items.flatMap((item) => [item, ...allCategories(item.children || [])]);
  return (
    <>
      {[...sections]
        .filter((section) => section.isVisible)
        .sort((a, b) => a.order - b.order)
        .map((section) => {
          if (section.type === 'catalog')
            return (
              <div key={section.id} id={section.id}>
                {catalog?.(section)}
              </div>
            );
          if (section.type === 'page_heading')
            return (
              <header
                key={section.id}
                id={section.id}
                className="mx-auto max-w-7xl px-5 pb-4 pt-10 md:px-8"
              >
                <h1 className="text-4xl font-semibold tracking-tight">{section.title}</h1>
                {section.subtitle && (
                  <p className="mt-4 max-w-2xl leading-7 text-gray-500">{section.subtitle}</p>
                )}
              </header>
            );
          if (store.theme?.template === 'sanctuary')
            return (
              <SanctuaryHome
                key={section.id}
                store={{ ...store, homeSections: [section] }}
                products={products}
                categories={categories}
                billboards={billboards}
              />
            );
          if (
            store.theme?.template === 'chai' ||
            ['story', 'values', 'steps'].includes(section.type)
          )
            return (
              <ChaiHome
                key={section.id}
                store={{ ...store, homeSections: [section] }}
                products={products}
                categories={categories}
                billboards={billboards}
              />
            );
          const banners = (section.billboardIds || [])
            .map((id) => billboards.find((banner) => banner._id === id && banner.isActive))
            .filter((banner): banner is Billboard => Boolean(banner));
          if (
            section.type === 'banner' ||
            (section.type === 'hero' && section.billboardIds?.length)
          )
            return banners.length ? (
              <section key={section.id} id={section.id}>
                <HeroCarousel billboards={banners} storeSlug={store.slug} />
              </section>
            ) : null;
          if (section.type === 'hero')
            return (
              <section
                key={section.id}
                id={section.id}
                className="bg-stone-50 px-5 py-20 dark:bg-zinc-950 md:px-8"
              >
                <div className="mx-auto max-w-7xl">
                  {section.billboardIds === undefined && section.imageUrl && (
                    <img
                      src={section.imageUrl}
                      alt={section.imageAlt || section.title}
                      className="mb-8 max-h-[500px] w-full object-cover"
                    />
                  )}
                  <p className="mb-4 text-sm uppercase tracking-widest">{section.eyebrow}</p>
                  <h1 className="max-w-3xl whitespace-pre-line text-5xl font-semibold md:text-7xl">
                    {section.title}
                  </h1>
                  <p className="mt-6 max-w-2xl leading-8 text-gray-500">{section.subtitle}</p>
                  {section.buttonLabel && (
                    <Link
                      className="mt-8 inline-block rounded-full bg-black px-7 py-4 text-white dark:bg-white dark:text-black"
                      href={storeHref(section.ctaLink, store.slug)}
                    >
                      {section.buttonLabel}
                    </Link>
                  )}
                </div>
              </section>
            );
          if (section.type === 'newsletter')
            return (
              <NewsletterSection
                key={section.id}
                storeId={store._id}
                title={section.title}
                subtitle={section.subtitle}
                buttonLabel={section.buttonLabel}
                consentText={section.consentText}
              />
            );
          if (['featured_categories', 'category_collection'].includes(section.type)) {
            const all = allCategories(categories);
            const selected = section.categoryIds?.length
              ? section.categoryIds
                  .map((id) => all.find((item) => item._id === id))
                  .filter((item): item is CategoryWithChildren => Boolean(item))
              : all;
            return (
              <FeaturedCategories
                key={section.id}
                categories={selected.slice(0, section.limit || 6)}
                storeSlug={store.slug}
                title={section.title}
                subtitle={section.subtitle}
                layout={section.layout}
              />
            );
          }
          const selected = section.productIds?.length
            ? section.productIds
                .map((id) => products.find((item) => item._id === id))
                .filter((item): item is Product => Boolean(item))
            : products;
          if (
            section.layout === 'carousel' ||
            ['spotlight', 'editorial_spotlight'].includes(section.type)
          )
            return (
              <ProductSpotlight
                key={section.id}
                title={section.title}
                subtitle={section.subtitle}
                products={selected.slice(0, section.limit || 8)}
                storeSlug={store.slug}
              />
            );
          return (
            <section
              key={section.id}
              id={section.id}
              className="mx-auto max-w-7xl px-5 py-12 md:px-8"
            >
              <h2 className="mb-4 text-3xl font-semibold">{section.title}</h2>
              {section.subtitle && <p className="mb-8 text-gray-500">{section.subtitle}</p>}
              <ProductGrid
                products={selected.slice(0, section.limit || 8)}
                storeSlug={store.slug}
              />
            </section>
          );
        })}
    </>
  );
}
