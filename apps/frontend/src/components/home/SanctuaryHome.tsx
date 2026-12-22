import Link from 'next/link';
import Image from 'next/image';
import { ShieldCheck, Mountain, Sparkles, Flame } from 'lucide-react';
import { storeHref } from '@repo/utils';
import type { Product, Store, CategoryWithChildren, Billboard, Attribute } from '@repo/types';
import { HeroCarousel } from './HeroCarousel';
import { NewsletterSection } from './NewsletterSection';

function pickAttr(attributes: Attribute[] | undefined, names: string[], fallbackIndex?: number) {
  if (!attributes?.length) return '';
  for (const name of names) {
    const match = attributes.find((a) => a.name.toLowerCase() === name.toLowerCase());
    if (match?.value) return match.value;
  }
  if (fallbackIndex !== undefined && attributes[fallbackIndex]?.value) {
    return attributes[fallbackIndex].value;
  }
  return '';
}

function SacredDivider() {
  return (
    <div className="sanctuary-divider" aria-hidden="true">
      <span />
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3L14.8 9.2L21 12L14.8 14.8L12 21L9.2 14.8L3 12L9.2 9.2L12 3Z"
          stroke="currentColor"
          strokeWidth="1.15"
        />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
      <span />
    </div>
  );
}

export function SanctuaryHome({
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
  const icons = [ShieldCheck, Mountain, Sparkles, Flame];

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
          ) {
            return null;
          }

          if (original.type === 'banner' || (original.type === 'hero' && selected.length > 1)) {
            return selected.length ? (
              <div id={original.id} key={original.id}>
                <HeroCarousel billboards={selected} storeSlug={store.slug} />
              </div>
            ) : null;
          }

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
                  imageUrl:
                    original.billboardIds !== undefined ? banner?.imageUrl : original.imageUrl,
                };

          const title = <span style={{ whiteSpace: 'pre-line' }}>{section.title}</span>;

          if (section.type === 'hero') {
            return (
              <section id={section.id} key={section.id} className="sanctuary-hero">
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
                <div className="sanctuary-hero-shade" />
                <div className="sanctuary-hero-copy">
                  {section.eyebrow && <p className="sanctuary-eyebrow">{section.eyebrow}</p>}
                  <h1>{title}</h1>
                  {section.subtitle && (
                    <p className="sanctuary-hero-subtitle" style={{ whiteSpace: 'pre-line' }}>
                      {section.subtitle}
                    </p>
                  )}
                  <div className="sanctuary-hero-actions">
                    {section.buttonLabel && (
                      <Link
                        className="sanctuary-button sanctuary-button-light"
                        href={storeHref(section.ctaLink, store.slug)}
                      >
                        {section.buttonLabel}
                      </Link>
                    )}
                    <Link
                      className="sanctuary-button sanctuary-button-ghost"
                      href={`${base}/mukhi-guide`}
                    >
                      Mukhi Guide
                    </Link>
                  </div>
                </div>
                {section.imageCaption && (
                  <div className="sanctuary-hero-bottom">
                    <span>{section.imageCaption}</span>
                    <span>X-RAY LAB CERTIFIED · PAN-INDIA INSURED DELIVERY</span>
                  </div>
                )}
              </section>
            );
          }

          if (section.type === 'values') {
            return (
              <div id={section.id} key={section.id} className="sanctuary-values">
                {section.items?.map((item, index) => {
                  const Icon = icons[index % icons.length];
                  return (
                    <div key={index} className="sanctuary-value-item">
                      <Icon size={20} strokeWidth={1.5} />
                      <div>
                        <strong>{item.title}</strong>
                        {item.text && <span>{item.text}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          }

          if (['featured_categories', 'category_collection'].includes(section.type)) {
            const all = categories.flatMap((category) => [category, ...(category.children || [])]);
            const chosen = section.categoryIds?.length
              ? section.categoryIds
                  .map((id) => all.find((c) => c._id === id))
                  .filter((c): c is CategoryWithChildren => Boolean(c))
              : all;
            const visibleCategories = chosen.slice(0, section.limit || 4);
            if (!visibleCategories.length) return null;

            return (
              <section id={section.id} key={section.id} className="sanctuary-categories">
                <div className="sanctuary-section-heading sanctuary-section-centered">
                  {section.eyebrow && <p className="sanctuary-eyebrow">{section.eyebrow}</p>}
                  <h2>{title}</h2>
                  {section.subtitle && <p className="sanctuary-lead">{section.subtitle}</p>}
                </div>
                <div className="sanctuary-category-grid">
                  {visibleCategories.map((category) => (
                    <Link
                      key={category._id}
                      href={`${base}/category/${category.slug}`}
                      className="sanctuary-category-card"
                    >
                      <div className="sanctuary-category-arch">
                        {category.imageUrl && (
                          <Image
                            width={600}
                            height={750}
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            src={category.imageUrl}
                            alt={category.name}
                            loading="lazy"
                          />
                        )}
                        <div className="sanctuary-category-scrim" />
                        <div className="sanctuary-category-overlay">
                          <h3>{category.name}</h3>
                          {category.description && <p>{category.description}</p>}
                          <span className="sanctuary-category-cta">Explore collection</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          }

          if (['featured_products', 'spotlight', 'editorial_spotlight'].includes(section.type)) {
            const chosen = section.productIds?.length
              ? section.productIds
                  .map((id) => products.find((product) => product._id === id))
                  .filter((product): product is Product => Boolean(product))
              : ordered;

            return (
              <section id={section.id} key={section.id} className="sanctuary-collection">
                <SacredDivider />
                <div className="sanctuary-section-heading">
                  <div>
                    {section.eyebrow && <p className="sanctuary-eyebrow">{section.eyebrow}</p>}
                    <h2>{title}</h2>
                    {section.subtitle && <p className="sanctuary-lead">{section.subtitle}</p>}
                  </div>
                  {section.buttonLabel && (
                    <Link
                      className="sanctuary-text-link"
                      href={storeHref(section.ctaLink, store.slug)}
                    >
                      {section.buttonLabel}
                    </Link>
                  )}
                </div>
                <div className="sanctuary-product-grid">
                  {chosen.slice(0, section.limit || 9).map((product, index) => {
                    const leftMeta = pickAttr(
                      product.attributes,
                      ['Mukhi', 'Form', 'Ruling Deity', 'Bead Type'],
                      0
                    );
                    const rightMeta = pickAttr(
                      product.attributes,
                      ['Origin', 'Certification', 'Bead Size'],
                      1
                    );
                    const benefit = pickAttr(
                      product.attributes,
                      ['Spiritual Intention', 'Spiritual Significance', 'Ruling Deity', 'Mantra'],
                      2
                    );

                    return (
                      <article key={product._id} className="sanctuary-product-card">
                        <Link href={`${base}/product/${product.slug}`}>
                          <div className="sanctuary-product-photo">
                            <Image
                              width={640}
                              height={640}
                              sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw"
                              src={product.featuredImage}
                              alt={product.name}
                              loading={index < 3 ? 'eager' : 'lazy'}
                            />
                            {product.isFeatured && (
                              <span className="sanctuary-product-tag">CERTIFIED PICK</span>
                            )}
                          </div>
                          {(leftMeta || rightMeta) && (
                            <div className="sanctuary-product-meta">
                              <span>{leftMeta}</span>
                              <span>{rightMeta}</span>
                            </div>
                          )}
                          <div className="sanctuary-product-title">
                            <h3>{product.name}</h3>
                            <span>
                              {product.hasVariants ? 'From ' : ''}₹
                              {product.sellingPrice.toLocaleString('en-IN')}
                            </span>
                          </div>
                          {benefit && <p>{benefit}</p>}
                          <span className="sanctuary-product-link">Explore sacred piece</span>
                        </Link>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          }

          if (section.type === 'story') {
            return (
              <section id={section.id} key={section.id} className="sanctuary-story">
                <div className="sanctuary-story-image">
                  {section.imageUrl && (
                    <Image
                      width={900}
                      height={1080}
                      sizes="(max-width: 900px) 100vw, 50vw"
                      src={section.imageUrl}
                      alt={section.imageAlt || section.title}
                      loading="lazy"
                    />
                  )}
                  {section.imageCaption && <span>{section.imageCaption}</span>}
                </div>
                <div className="sanctuary-story-copy">
                  {section.eyebrow && <p className="sanctuary-eyebrow">{section.eyebrow}</p>}
                  <h2>{title}</h2>
                  {section.content?.split('\n\n').map((text, index) => (
                    <p key={index}>{text}</p>
                  ))}
                  {section.buttonLabel && (
                    <Link
                      className="sanctuary-button"
                      href={storeHref(section.ctaLink, store.slug)}
                    >
                      {section.buttonLabel}
                    </Link>
                  )}
                </div>
              </section>
            );
          }

          if (section.type === 'steps') {
            return (
              <section id={section.id} key={section.id} className="sanctuary-ritual">
                <div className="sanctuary-ritual-intro">
                  {section.eyebrow && <p className="sanctuary-eyebrow">{section.eyebrow}</p>}
                  <h2>{title}</h2>
                  {section.subtitle && <p className="sanctuary-lead">{section.subtitle}</p>}
                </div>
                {section.items?.map((item, index) => (
                  <div key={index} className="sanctuary-ritual-step">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <h3>{item.title}</h3>
                    {item.text && <p>{item.text}</p>}
                  </div>
                ))}
              </section>
            );
          }

          if (section.type === 'newsletter') {
            return (
              <div id={section.id} key={section.id} className="sanctuary-newsletter">
                <NewsletterSection
                  storeId={store._id}
                  title={section.title}
                  subtitle={section.subtitle}
                  buttonLabel={section.buttonLabel}
                  consentText={section.consentText}
                />
              </div>
            );
          }

          return null;
        })}
    </>
  );
}
