import Link from 'next/link';
import Image from 'next/image';
import { Leaf, Mountain, Coffee } from 'lucide-react';
import { storeHref } from '@repo/utils';
import type { Product, Store, CategoryWithChildren, Billboard } from '@repo/types';
import { HeroCarousel } from './HeroCarousel';
import { NewsletterSection } from './NewsletterSection';
import { FeaturedCategories } from './FeaturedCategories';

export function ChaiHome({
  products,
  store,
  categories = [],
  billboards = [],
}: {
  products: Product[];
  store: Store;
  categories?: CategoryWithChildren[];
  billboards?: Billboard[];
}) {
  const base = `/${store.slug}`;
  const ordered = [...products].sort(
    (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.name.localeCompare(b.name)
  );
  const icons = [Mountain, Leaf, Coffee];
  return (
    <>
      {(store.homeSections || [])
        .filter((section) => section.isVisible)
        .sort((a, b) => a.order - b.order)
        .map((original) => {
          const selected = (original.billboardIds || [])
            .map((id) => billboards.find((banner) => banner._id === id && banner.isActive))
            .filter((banner): banner is Billboard => Boolean(banner));
          if (
            ['hero', 'banner'].includes(original.type) &&
            original.billboardIds?.length &&
            !selected.length
          )
            return null;
          if (original.type === 'banner' || (original.type === 'hero' && selected.length > 1))
            return selected.length ? (
              <div id={original.id} key={original.id}>
                <HeroCarousel billboards={selected} storeSlug={store.slug} />
              </div>
            ) : null;
          const banner = selected[0];
          const section =
            banner && original.type === 'hero'
              ? {
                  ...original,
                  title: banner.title,
                  subtitle: banner.subtitle,
                  buttonLabel: banner.ctaText,
                  ctaLink: banner.ctaLink,
                  imageUrl: banner.imageUrl,
                }
              : {
                  ...original,
                  imageUrl: original.billboardIds !== undefined ? banner?.imageUrl : original.imageUrl,
                };
          const title = <span style={{ whiteSpace: 'pre-line' }}>{section.title}</span>;
          if (section.type === 'hero')
            return (
              <section id={section.id} key={section.id} className="chai-hero">
                {section.imageUrl && (
                  <Image
                    fill
                    sizes="100vw"
                    priority
                    src={section.imageUrl}
                    alt={section.imageAlt || section.title}
                    fetchPriority="high"
                  />
                )}
                <div className="chai-hero-shade" />
                <div className="chai-hero-copy">
                  <p className="chai-eyebrow">{section.eyebrow}</p>
                  <h1>{title}</h1>
                  <p style={{ whiteSpace: 'pre-line' }}>{section.subtitle}</p>
                  {section.buttonLabel && (
                    <Link
                      className="chai-button chai-button-light"
                      href={storeHref(section.ctaLink, store.slug)}
                    >
                      {section.buttonLabel}
                    </Link>
                  )}
                </div>
                <div className="chai-hero-bottom">
                  <span>{section.imageCaption}</span>
                </div>
              </section>
            );
          if (section.type === 'values')
            return (
              <div id={section.id} key={section.id} className="chai-values">
                {section.items?.map((item, index) => {
                  const Icon = icons[index % icons.length];
                  return (
                    <span key={index}>
                      <Icon size={19} />
                      {item.title}
                    </span>
                  );
                })}
              </div>
            );
          if (['featured_products', 'spotlight', 'editorial_spotlight'].includes(section.type)) {
            const selected = section.productIds?.length
              ? section.productIds
                  .map((id) => products.find((product) => product._id === id))
                  .filter((product): product is Product => Boolean(product))
              : ordered;
            return (
              <section id={section.id} key={section.id} className="chai-collection">
                <div className="chai-section-heading">
                  <div>
                    <p className="chai-eyebrow">{section.eyebrow}</p>
                    <h2>{title}</h2>
                    {section.subtitle && <p>{section.subtitle}</p>}
                  </div>
                  {section.buttonLabel && (
                    <Link href={storeHref(section.ctaLink, store.slug)}>{section.buttonLabel}</Link>
                  )}
                </div>
                <div className="chai-product-grid">
                  {selected.slice(0, section.limit || 8).map((product) => (
                    <article key={product._id} className="chai-product-card">
                      <Link href={`${base}/product/${product.slug}`}>
                        <div className="chai-product-photo">
                          <Image
                            width={600}
                            height={600}
                            sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw"
                            src={product.featuredImage}
                            alt={product.name}
                            loading="lazy"
                          />
                          {product.isFeatured && <span className="chai-product-tag">FEATURED</span>}
                        </div>
                        <div className="chai-product-meta">
                          <span>
                            {product.attributes?.find((a) => a.name === 'Tasting notes')?.value}
                          </span>
                          <span>
                            {product.attributes?.find((a) => a.name === 'Pack sizes')?.value}
                          </span>
                        </div>
                        <div className="chai-product-title">
                          <h3>{product.name}</h3>
                          <span>From ₹{product.sellingPrice}</span>
                        </div>
                        <p>{product.attributes?.find((a) => a.name === 'Tea style')?.value}</p>
                        <span className="chai-product-link">View product</span>
                      </Link>
                    </article>
                  ))}
                </div>
              </section>
            );
          }
          if (section.type === 'story')
            return (
              <section id={section.id} key={section.id} className="chai-story">
                <div className="chai-story-image">
                  {section.imageUrl && (
                    <Image
                      width={800}
                      height={900}
                      sizes="(max-width: 900px) 100vw, 50vw"
                      src={section.imageUrl}
                      alt={section.imageAlt || section.title}
                      loading="lazy"
                    />
                  )}
                  <span>{section.imageCaption}</span>
                </div>
                <div className="chai-story-copy">
                  <p className="chai-eyebrow">{section.eyebrow}</p>
                  <h2>{title}</h2>
                  {section.content?.split('\n\n').map((text, index) => (
                    <p key={index}>{text}</p>
                  ))}
                  {section.buttonLabel && (
                    <Link className="chai-button" href={storeHref(section.ctaLink, store.slug)}>
                      {section.buttonLabel}
                    </Link>
                  )}
                </div>
              </section>
            );
          if (section.type === 'steps')
            return (
              <section id={section.id} key={section.id} className="chai-brewing">
                <div>
                  <p className="chai-eyebrow">{section.eyebrow}</p>
                  <h2>{title}</h2>
                </div>
                {section.items?.map((item, index) => (
                  <div key={index} className="chai-brew-step">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </div>
                ))}
              </section>
            );
          if (section.type === 'newsletter')
            return (
              <div id={section.id} key={section.id} className="chai-newsletter">
                <NewsletterSection
                  storeId={store._id}
                  title={section.title}
                  subtitle={section.subtitle}
                  buttonLabel={section.buttonLabel}
                  consentText={section.consentText}
                />
              </div>
            );
          if (['featured_categories', 'category_collection'].includes(section.type)) {
            const all = categories.flatMap((category) => [category, ...(category.children || [])]);
            const selected = section.categoryIds?.length
              ? section.categoryIds
                  .map((id) => all.find((c) => c._id === id))
                  .filter((c): c is CategoryWithChildren => Boolean(c))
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
          return null;
        })}
    </>
  );
}
