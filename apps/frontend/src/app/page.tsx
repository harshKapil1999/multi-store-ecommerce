import { api } from '@/lib/api';
import type { Store, Product } from '@repo/types';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, ArrowRight, ShoppingBag, PackageCheck, Mail, Store as StoreIcon } from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { POLICY_TITLES } from '@/lib/policies';

export const dynamic = 'force-dynamic';

type StoreWithProducts = {
  store: Store;
  products: Product[];
};

function interleaveStoreProducts(groups: StoreWithProducts[], limit: number) {
  const picked: { store: Store; product: Product }[] = [];
  const activeGroups = groups.filter((g) => g.products.length > 0);
  let round = 0;
  while (picked.length < limit && activeGroups.length > 0) {
    let addedInRound = false;
    for (const group of activeGroups) {
      const product = group.products[round];
      if (product && picked.length < limit) {
        picked.push({ store: group.store, product });
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round += 1;
  }
  return picked;
}

export default async function Home() {
  const result = await api.get<{ data: Store[] }>('/stores?limit=100');
  const stores = result.data || [];

  const storesWithProducts: StoreWithProducts[] = await Promise.all(
    stores.map(async (store) => {
      try {
        const res = await api.get<{ data: Product[] }>(
          `/stores/${store._id}/products?limit=4&sortBy=createdAt&sortOrder=desc`
        );
        const list = res.data || [];
        // Prefer featured items first so each store shows its signature products
        const ordered = [...list].sort(
          (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.name.localeCompare(b.name)
        );
        return { store, products: ordered };
      } catch {
        return { store, products: [] };
      }
    })
  );

  const heroItems = interleaveStoreProducts(storesWithProducts, 4);
  const crossStoreHighlights = interleaveStoreProducts(storesWithProducts, 8);

  return (
    <main
      id="main-content"
      className="min-h-screen bg-[#f5f4ef] text-[#172b29] dark:bg-[#0e1116] dark:text-[#f4f5f7]"
    >
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-6 md:px-10">
        <Link href="/" className="text-2xl font-extrabold tracking-tight">
          crabtile<span className="text-[#78946b] dark:text-[#9cb88d]">.</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm md:flex">
          <a href="#collections" className="hover:opacity-75 transition-opacity">
            Our stores
          </a>
          {crossStoreHighlights.length > 0 && (
            <a href="#highlights" className="hover:opacity-75 transition-opacity">
              Curated pieces
            </a>
          )}
          <Link href="/about-us" className="hover:opacity-75 transition-opacity">
            Our story
          </Link>
          <Link href="/contact" className="hover:opacity-75 transition-opacity">
            Customer care
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <a
            href="#collections"
            className="rounded-full border border-current/20 px-5 py-2.5 text-sm font-semibold hover:bg-current/5 transition-colors"
          >
            Explore <ArrowUpRight className="ml-1 inline h-4 w-4" />
          </a>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-8 md:grid-cols-2 md:px-10 md:pb-24 md:pt-14">
        <div>
          <p className="mb-6 text-xs font-semibold uppercase tracking-[0.22em] opacity-75">
            {stores.length > 1
              ? `${stores.length} independent stores · One thoughtful destination`
              : 'A little discovery. An everyday favourite.'}
          </p>
          <h1 className="max-w-xl text-5xl font-semibold leading-[1.03] tracking-[-0.05em] sm:text-6xl md:text-7xl lg:text-[5.25rem]">
            Find your
            <br />
            next{' '}
            <span className="font-serif italic text-[#6b8060] dark:text-[#b5cb9d]">
              favourite.
            </span>
          </h1>
          <p className="mt-7 max-w-md text-base leading-7 opacity-75">
            Discover independent houses crafted with care — from Himalayan tea gardens to sacred
            Rudraksha sanctuaries. Browse every storefront in one place.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href="#collections"
              className="inline-flex items-center gap-6 rounded-full bg-[#172b29] px-7 py-4 text-sm font-semibold text-white transition hover:opacity-90 dark:bg-[#f4f5f7] dark:text-[#0e1116]"
            >
              Explore all stores <ArrowRight className="h-4 w-4" />
            </a>
            {crossStoreHighlights.length > 0 && (
              <a
                href="#highlights"
                className="inline-flex items-center gap-2 rounded-full border border-current/20 px-6 py-4 text-sm font-semibold transition hover:bg-current/5"
              >
                Shop highlights
              </a>
            )}
          </div>
          {stores.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium uppercase tracking-wider opacity-55">
                Live stores:
              </span>
              {stores.map((store) => (
                <Link
                  key={store._id}
                  href={`/${store.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-current/15 bg-white/60 px-3.5 py-1.5 text-xs font-semibold transition hover:bg-white dark:bg-white/5 dark:hover:bg-white/10"
                >
                  {store.name}
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </Link>
              ))}
            </div>
          )}
          <p className="mt-7 text-xs opacity-60">
            Based in Himachal Pradesh. Delivering across India.
          </p>
        </div>

        <div className="relative grid grid-cols-2 gap-3 md:gap-4">
          {heroItems.map(({ store, product }, index) => (
            <Link
              key={`${store._id}-${product._id}`}
              href={`/${store.slug}/product/${product.slug}`}
              className={`group relative overflow-hidden rounded-2xl bg-[#e8e9e2] dark:bg-white/5 ${
                index % 2 ? 'translate-y-6' : ''
              }`}
            >
              <div className="relative aspect-[4/5]">
                {product.featuredImage && (
                  <Image
                    src={product.featuredImage}
                    alt={`${product.name} from ${store.name}`}
                    fill
                    sizes="(max-width: 768px) 46vw, 24vw"
                    priority={index < 2}
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                )}
              </div>
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-xl bg-white/95 px-3 py-2.5 text-[#172b29] shadow-sm backdrop-blur-sm">
                <div className="min-w-0">
                  <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6b8060]">
                    {store.name}
                  </span>
                  <span className="block truncate text-xs font-semibold leading-4">
                    {product.name}
                  </span>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </div>
            </Link>
          ))}
          {!heroItems.length && (
            <div className="col-span-2 flex aspect-square items-center justify-center rounded-3xl bg-[#e4e9dc] text-[#78946b] dark:bg-white/5">
              <ShoppingBag size={100} strokeWidth={1} />
            </div>
          )}
        </div>
      </section>

      <section id="collections" className="mx-auto max-w-7xl px-5 py-14 md:px-10 md:py-20">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5 border-b border-current/15 pb-7">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] opacity-70">
              Explore Crabtile
            </p>
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
              Our independent storefronts.
            </h2>
          </div>
          <span className="text-sm opacity-60">
            {stores.length} active store{stores.length === 1 ? '' : 's'} — visit each house for its
            complete experience.
          </span>
        </div>

        <div
          className={`grid gap-6 ${
            storesWithProducts.length > 1 ? 'md:grid-cols-2' : ''
          }`}
        >
          {storesWithProducts.map(({ store, products }) => (
            <article
              key={store._id}
              className="group flex flex-col justify-between gap-6 rounded-2xl border border-current/10 bg-white/70 p-7 transition hover:bg-white dark:bg-white/[0.04] dark:hover:bg-white/[0.07] md:p-8"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-current/10 bg-white p-2.5 dark:bg-white/10">
                      {store.logo ? (
                        <Image
                          src={store.logo}
                          alt={`${store.name} logo`}
                          width={52}
                          height={52}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <StoreIcon className="h-7 w-7 text-[#172b29] dark:text-[#f4f5f7]" strokeWidth={1.5} />
                      )}
                    </div>
                    <div>
                      <h3 className="text-2xl font-semibold tracking-tight">{store.name}</h3>
                      <p className="mt-1 text-xs font-medium opacity-55">/{store.slug}</p>
                    </div>
                  </div>
                  <Link
                    href={`/${store.slug}`}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#172b29] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 dark:bg-[#f4f5f7] dark:text-[#0e1116]"
                  >
                    Visit store
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {store.description && (
                  <p className="mt-5 text-sm leading-6 opacity-75">{store.description}</p>
                )}
              </div>

              {products.length > 0 && (
                <div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {products.slice(0, 3).map((product) => (
                      <Link
                        key={product._id}
                        href={`/${store.slug}/product/${product.slug}`}
                        className="group/item relative aspect-square overflow-hidden rounded-xl bg-[#e8e9e2] dark:bg-white/5"
                      >
                        {product.featuredImage && (
                          <Image
                            src={product.featuredImage}
                            alt={product.name}
                            fill
                            sizes="(max-width: 768px) 28vw, 14vw"
                            className="object-cover transition-transform duration-500 group-hover/item:scale-105"
                          />
                        )}
                      </Link>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs font-semibold">
                    <Link
                      href={`/${store.slug}`}
                      className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                    >
                      Explore {store.name}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/${store.slug}/products`}
                      className="opacity-65 transition-opacity hover:opacity-100"
                    >
                      Browse all products
                    </Link>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>

        {!stores.length && (
          <p className="py-12 text-center opacity-60">
            Our next collection is on its way. Check back soon.
          </p>
        )}
      </section>

      {crossStoreHighlights.length > 0 && (
        <section id="highlights" className="mx-auto max-w-7xl px-5 pb-20 pt-4 md:px-10">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-5 border-b border-current/15 pb-6">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] opacity-70">
                Across every house
              </p>
              <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
                Curated from all stores.
              </h2>
            </div>
            <span className="text-sm opacity-60">
              Highlights from every active collection on Crabtile.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {crossStoreHighlights.map(({ store, product }) => (
              <Link
                key={`highlight-${store._id}-${product._id}`}
                href={`/${store.slug}/product/${product.slug}`}
                className="group flex flex-col"
              >
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#e8e9e2] dark:bg-white/5">
                  {product.featuredImage && (
                    <Image
                      src={product.featuredImage}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 46vw, 23vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#172b29] backdrop-blur-sm">
                    {store.name}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <h3 className="line-clamp-1 text-sm font-semibold group-hover:underline underline-offset-4">
                    {product.name}
                  </h3>
                  <span className="shrink-0 text-sm font-medium opacity-75">
                    ₹{product.sellingPrice.toLocaleString('en-IN')}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="bg-[#dfe6d4] dark:bg-white/[0.04]">
        <div className="mx-auto grid max-w-7xl gap-9 px-5 py-12 md:grid-cols-3 md:px-10">
          {[
            [
              ShoppingBag,
              'Make it yours',
              'Explore product details, choose your options, and save your favourites.',
            ],
            [
              PackageCheck,
              'Follow every step',
              'Keep your order and delivery updates together in your account.',
            ],
            [
              Mail,
              'A real point of contact',
              'Product questions or an order to check? Our support team is an email away.',
            ],
          ].map(([Icon, title, copy]: any) => (
            <div key={title} className="flex gap-4">
              <Icon className="mt-1 h-6 w-6 shrink-0" strokeWidth={1.4} />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-2 max-w-xs text-sm leading-6 opacity-70">{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto max-w-7xl px-5 py-12 md:px-10">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div>
            <Link href="/" className="text-2xl font-bold tracking-tight">
              crabtile.
            </Link>
            <p className="mt-3 text-sm opacity-60">Himachal Pradesh, India</p>
            <a
              className="mt-2 inline-block text-sm underline underline-offset-4"
              href="mailto:support@crabtile.com"
            >
              support@crabtile.com
            </a>
          </div>
          <nav
            aria-label="Customer information"
            className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm opacity-75"
          >
            {Object.entries(POLICY_TITLES).map(([slug, title]) => (
              <Link key={slug} href={`/${slug}`}>
                {title}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-10 border-t border-current/10 pt-6 text-xs opacity-50">
          © {new Date().getFullYear()} Crabtile. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
