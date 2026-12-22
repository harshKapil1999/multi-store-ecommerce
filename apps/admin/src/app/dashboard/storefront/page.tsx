'use client';
import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { BillboardSelect } from '@/components/BillboardSelect';
import { defaultCatalogSections } from '@repo/types';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2, Save, ExternalLink } from 'lucide-react';
import type {
  Store,
  Category,
  HomeSectionConfig,
  HomeSectionType,
  NavItem,
  FooterConfig,
} from '@repo/types';
import { useSelectedStore } from '@/contexts/store-context';
import { useUpdateStore } from '@/hooks/useStores';
import { useProducts } from '@/hooks/useProducts';
import { useCategories, useUpdateCategory } from '@/hooks/useCategories';
const sectionNames: Record<HomeSectionType, string> = {
  hero: 'Welcome banner',
  banner: 'Promotional banners',
  page_heading: 'Page heading',
  catalog: 'Product catalog',
  values: 'Highlights',
  story: 'Your story',
  steps: 'Step by step',
  featured_products: 'Product collection',
  featured_categories: 'Featured collections',
  category_collection: 'Collections',
  spotlight: 'Product spotlight',
  editorial_spotlight: 'Editorial products',
  newsletter: 'Email signup',
};
export default function StorefrontEditor() {
  return (
    <Suspense fallback={<p>Opening page editor…</p>}>
      <PageEditor />
    </Suspense>
  );
}
function PageEditor() {
  const { store } = useSelectedStore();
  const search = useSearchParams();
  const target = search.get('page') || 'home';
  const { data: categories, isLoading } = useCategories(store?._id || '');
  if (!store || isLoading) return <p>Opening page editor…</p>;
  const list: Category[] = categories?.data || [];
  const category = list.find((item) => item._id === target);
  if (!['home', 'catalog'].includes(target) && !category)
    return <p>Category not found in your store.</p>;
  return (
    <Editor
      key={`${store._id}-${target}`}
      store={store}
      target={target}
      category={category}
      categoryOptions={list}
    />
  );
}
function Editor({
  store,
  target,
  category,
  categoryOptions,
}: {
  store: Store;
  target: string;
  category?: Category;
  categoryOptions: Category[];
}) {
  const router = useRouter();
  const storeUpdate = useUpdateStore(store._id);
  const categoryUpdate = useUpdateCategory(store._id, category?._id || '');
  const update = category ? categoryUpdate : storeUpdate;
  const { data: products } = useProducts(store._id, { limit: 100 });
  const [productFilter, setProductFilter] = useState('');
  const initialSections = category
    ? (category.pageSections ??
      defaultCatalogSections(
        category.name,
        category.description,
        (category.billboards || []).map((b) => (typeof b === 'string' ? b : b._id))
      ))
    : target === 'catalog'
      ? (store.catalogSections ?? defaultCatalogSections())
      : store.homeSections || [];
  const previewPath = category
    ? `/${store.slug}/category/${category.slug}`
    : target === 'catalog'
      ? `/${store.slug}/products`
      : `/${store.slug}`;
  const [tab, setTab] = useState('Homepage'),
    [sections, setSections] = useState<HomeSectionConfig[]>(
      [...initialSections].sort((a, b) => a.order - b.order)
    );
  const [navigation, setNavigation] = useState<NavItem[]>(store.navigation || []),
    [footer, setFooter] = useState<FooterConfig>(
      store.footer || { sections: [], copyright: '', bottomLinks: [] }
    );
  const [theme, setTheme] = useState(
      store.theme || { primaryColor: '#173e35', secondaryColor: '#f7f4ec', fontFamily: 'Arial' }
    ),
    [name, setName] = useState(store.name),
    [description, setDescription] = useState(store.description || ''),
    [logo, setLogo] = useState(store.logo || '');
  const [topBar, setTopBar] = useState(
      store.topBar || { isVisible: true, text: '', message: '', links: [] }
    ),
    [error, setError] = useState(''),
    [dirty, setDirty] = useState(false);
  function change(index: number, patch: Partial<HomeSectionConfig>) {
    setSections(sections.map((section, i) => (i === index ? { ...section, ...patch } : section)));
    setDirty(true);
  }
  function move(index: number, direction: number) {
    const next = [...sections];
    if (index + direction < 0 || index + direction >= next.length) return;
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    setSections(next.map((section, order) => ({ ...section, order })));
    setDirty(true);
  }
  function toggleSelection(index: number, key: 'productIds' | 'categoryIds', id: string) {
    const selected = sections[index][key] || [];
    change(index, {
      [key]: selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id],
    });
  }
  return (
    <form
      noValidate
      className="merchant-editor"
      onChange={() => setDirty(true)}
      onSubmit={async (event) => {
        event.preventDefault();
        setError('');
        const emptySection = sections.find((section) => !section.title.trim());
        if (emptySection) {
          setError('Every section needs a title before saving.');
          return;
        }
        const emptyItemSection = sections.find(
          (section) =>
            ['values', 'steps'].includes(section.type) &&
            (section.items || []).some((item) => !item.title.trim())
        );
        if (emptyItemSection) {
          setError(`Add a heading for every card in "${emptyItemSection.title}" before saving.`);
          return;
        }
        if (target === 'home' && !name.trim()) {
          setError('Store name cannot be empty.');
          setTab('Brand & announcement');
          return;
        }
        try {
          const ordered = sections.map((section, order) => ({ ...section, order }));
          if (category) await categoryUpdate.mutateAsync({ pageSections: ordered });
          else if (target === 'catalog')
            await storeUpdate.mutateAsync({ catalogSections: ordered });
          else
            await storeUpdate.mutateAsync({
              name,
              description,
              logo,
              theme,
              topBar,
              navigation,
              footer,
              homeSections: ordered,
            });
          setDirty(false);
        } catch (err: any) {
          setError(err.response?.data?.message || 'Unable to save. Please check your details.');
        }
      }}
    >
      <div className="merchant-page-heading">
        <div>
          <span className="merchant-eyebrow">MAKE YOURSELF AT HOME</span>
          <h1>
            {target === 'home' ? 'Your storefront.' : category ? category.name : 'All products.'}
          </h1>
          <p>Change what customers see, one thoughtful detail at a time.</p>
        </div>
        <div className="merchant-editor-actions">
          <a
            className="merchant-secondary"
            href={`${process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000'}${previewPath}`}
            target="_blank"
            rel="noreferrer"
          >
            Preview
            <ExternalLink size={15} />
          </a>
          <button className="merchant-primary" disabled={update.isPending || !dirty}>
            <Save size={16} />
            {update.isPending ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
      <div className="merchant-panel merchant-page-selector">
        <label>
          Page to customize
          <select
            value={target}
            onChange={(event) => {
              event.stopPropagation();
              if (dirty && !window.confirm('Discard the unsaved changes to this page?')) return;
              router.replace(`/dashboard/storefront?page=${event.target.value}`);
            }}
          >
            <option value="home">Homepage</option>
            <option value="catalog">All products</option>
            {categoryOptions.map((item) => (
              <option key={item._id} value={item._id}>
                Category · {item.name}
                {item.isActive ? '' : ' (hidden)'}
              </option>
            ))}
          </select>
        </label>
        <span>Sections and banners are saved for this page only.</span>
      </div>
      <div className="merchant-editor-tabs" role="tablist" aria-label="Storefront settings">
        {(target === 'home'
          ? ['Homepage', 'Brand & announcement', 'Navigation', 'Footer']
          : ['Homepage']
        ).map((label) => (
          <button
            role="tab"
            aria-selected={tab === label}
            type="button"
            key={label}
            onClick={() => setTab(label)}
          >
            {label === 'Homepage' ? 'Page sections' : label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="merchant-error">
          {error}
        </p>
      )}
      {tab === 'Homepage' && (
        <div className="merchant-editor-grid">
          <div>
            <div className="merchant-panel merchant-editor-intro">
              <h2>Your page, from top to bottom</h2>
              <p>
                Open a section to edit it. Move sections up or down, hide them, or choose exactly
                which products to show.
              </p>
            </div>
            {sections.map((section, index) => (
              <details
                key={section.id}
                className="merchant-panel merchant-section"
                open={sections.length === 1}
              >
                <summary>
                  <span className="merchant-section-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <strong>{section.title.replaceAll('\n', ' ')}</strong>
                    <small>
                      {sectionNames[section.type]} · {section.isVisible ? 'Visible' : 'Hidden'}
                    </small>
                  </div>
                  <span className="merchant-section-tools">
                    <button
                      aria-label={`Move ${section.title} up`}
                      type="button"
                      disabled={index === 0}
                      onClick={(event) => {
                        event.preventDefault();
                        move(index, -1);
                      }}
                    >
                      <ArrowUp size={16} />
                    </button>
                    <button
                      aria-label={`Move ${section.title} down`}
                      type="button"
                      disabled={index === sections.length - 1}
                      onClick={(event) => {
                        event.preventDefault();
                        move(index, 1);
                      }}
                    >
                      <ArrowDown size={16} />
                    </button>
                    <button
                      aria-label={section.isVisible ? 'Hide section' : 'Show section'}
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        change(index, { isVisible: !section.isVisible });
                      }}
                    >
                      {section.isVisible ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                  </span>
                </summary>
                <div className="merchant-form">
                  <label>
                    {['hero', 'banner'].includes(section.type) && section.billboardIds?.length
                      ? 'Section name (for your reference)'
                      : 'Section heading'}
                    <textarea
                      required
                      maxLength={120}
                      value={section.title}
                      onChange={(e) => change(index, { title: e.target.value })}
                    />
                  </label>
                  <label>
                    Small heading above the title
                    <input
                      maxLength={180}
                      value={section.eyebrow || ''}
                      onChange={(e) => change(index, { eyebrow: e.target.value })}
                    />
                  </label>
                  {section.type !== 'banner' && !(section.type === 'hero' && section.billboardIds?.length) && (
                    <label>
                      Short description
                      <textarea
                        maxLength={300}
                        value={section.subtitle || ''}
                        onChange={(e) => change(index, { subtitle: e.target.value })}
                      />
                    </label>
                  )}
                  {['hero', 'banner', 'story'].includes(section.type) && (
                    <>
                      <BillboardSelect
                        storeId={store._id}
                        value={section.billboardIds || []}
                        onChange={(ids) =>
                          change(index, { billboardIds: ids, imageUrl: undefined })
                        }
                        max={section.type === 'story' ? 1 : 12}
                        label={
                          section.type === 'story'
                            ? 'Story image from banner library'
                            : 'Banners to display in this section'
                        }
                      />
                      {section.imageUrl && section.billboardIds === undefined && (
                        <p className="merchant-notice">
                          This section uses an older direct image. Select a library banner to manage
                          it from Banners.
                        </p>
                      )}
                      <p className="merchant-field-hint">
                        {section.type === 'story'
                          ? 'The selected banner controls this image. Your story text stays below.'
                          : 'Banner image, headline, subtitle and button come from the Banners library. Hidden or deleted banners are not displayed.'}
                      </p>
                      <label>
                        Image description
                        <input
                          maxLength={300}
                          value={section.imageAlt || ''}
                          onChange={(event) => change(index, { imageAlt: event.target.value })}
                        />
                      </label>
                      <label>
                        Image caption
                        <input
                          maxLength={300}
                          value={section.imageCaption || ''}
                          onChange={(event) => change(index, { imageCaption: event.target.value })}
                        />
                      </label>
                    </>
                  )}
                  {section.type === 'catalog' && (
                    <fieldset className="merchant-picker">
                      <legend>Catalog controls</legend>
                      {(
                        [
                          ['showFilters', 'Show collection, price and pack filters'],
                          ['showSorting', 'Show sorting options'],
                          ['showProductCount', 'Show number of products'],
                        ] as const
                      ).map(([field, label]) => (
                        <label key={field}>
                          <input
                            type="checkbox"
                            checked={section[field] !== false}
                            onChange={(event) => change(index, { [field]: event.target.checked })}
                          />
                          {label}
                        </label>
                      ))}
                    </fieldset>
                  )}
                  {section.type === 'story' && (
                    <label>
                      Your story
                      <textarea
                        rows={7}
                        maxLength={10000}
                        value={section.content || ''}
                        onChange={(e) => change(index, { content: e.target.value })}
                      />
                      <small>Leave a blank line between paragraphs.</small>
                    </label>
                  )}
                  {!['values', 'steps', 'banner', 'catalog', 'page_heading'].includes(
                    section.type
                  ) &&
                    !(section.type === 'hero' && section.billboardIds?.length) && (
                      <>
                        <div className="merchant-field-row">
                          <label>
                            Button label
                            <input
                              maxLength={60}
                              value={section.buttonLabel || ''}
                              onChange={(e) => change(index, { buttonLabel: e.target.value })}
                            />
                          </label>
                          {section.type !== 'newsletter' && (
                            <label>
                              Button destination
                              <input
                                placeholder={`/${store.slug}/products`}
                                value={section.ctaLink || ''}
                                onChange={(e) => change(index, { ctaLink: e.target.value })}
                              />
                            </label>
                          )}
                        </div>
                        {section.type === 'newsletter' && (
                          <label>
                            Consent message
                            <input
                              maxLength={300}
                              value={section.consentText || ''}
                              onChange={(e) => change(index, { consentText: e.target.value })}
                            />
                          </label>
                        )}
                      </>
                    )}
                  {['values', 'steps'].includes(section.type) && (
                    <div className="merchant-item-editor">
                      {section.items?.map((item, itemIndex) => (
                        <div key={itemIndex}>
                          <label>
                            Card {itemIndex + 1} heading
                            <input
                              required
                              maxLength={180}
                              value={item.title}
                              onChange={(e) =>
                                change(index, {
                                  items: section.items!.map((entry, i) =>
                                    i === itemIndex ? { ...entry, title: e.target.value } : entry
                                  ),
                                })
                              }
                            />
                          </label>
                          {section.type === 'steps' && (
                            <label>
                              Description
                              <textarea
                                maxLength={1000}
                                value={item.text || ''}
                                onChange={(e) =>
                                  change(index, {
                                    items: section.items!.map((entry, i) =>
                                      i === itemIndex ? { ...entry, text: e.target.value } : entry
                                    ),
                                  })
                                }
                              />
                            </label>
                          )}
                          <button
                            className="merchant-text-danger"
                            type="button"
                            onClick={() =>
                              change(index, {
                                items: section.items!.filter((_, i) => i !== itemIndex),
                              })
                            }
                          >
                            Remove card
                          </button>
                        </div>
                      ))}
                      <button
                        className="merchant-secondary"
                        type="button"
                        disabled={(section.items?.length || 0) >= 12}
                        onClick={() =>
                          change(index, {
                            items: [...(section.items || []), { title: 'New highlight', text: '' }],
                          })
                        }
                      >
                        <Plus size={16} />
                        Add a card
                      </button>
                    </div>
                  )}
                  {['featured_products', 'spotlight', 'editorial_spotlight'].includes(
                    section.type
                  ) && (
                    <>
                      <label>
                        Maximum products
                        <input
                          type="number"
                          min={1}
                          max={24}
                          value={section.limit || 8}
                          onChange={(e) => change(index, { limit: Number(e.target.value) })}
                        />
                      </label>
                      <fieldset className="merchant-picker">
                        <legend>Choose products</legend>
                        <small>Leave all unchecked to choose products automatically.</small>
                        <input
                          type="search"
                          placeholder="Filter products..."
                          value={productFilter}
                          onChange={(e) => {
                            e.stopPropagation();
                            setProductFilter(e.target.value);
                          }}
                        />
                        {(products?.data || [])
                          .filter((product: any) =>
                            !productFilter.trim()
                              ? true
                              : String(product.name || '')
                                  .toLowerCase()
                                  .includes(productFilter.trim().toLowerCase())
                          )
                          .map((product: any) => (
                            <label key={product._id}>
                              <input
                                type="checkbox"
                                checked={section.productIds?.includes(product._id) || false}
                                onChange={() => toggleSelection(index, 'productIds', product._id)}
                              />
                              {product.name}
                            </label>
                          ))}
                      </fieldset>
                    </>
                  )}
                  {['featured_categories', 'category_collection'].includes(section.type) && (
                    <fieldset className="merchant-picker">
                      <legend>Choose collections</legend>
                      {categoryOptions.map((cat) => (
                        <label key={cat._id}>
                          <input
                            type="checkbox"
                            checked={section.categoryIds?.includes(cat._id) || false}
                            onChange={() => toggleSelection(index, 'categoryIds', cat._id)}
                          />
                          {cat.name}
                        </label>
                      ))}
                    </fieldset>
                  )}
                  <button
                    type="button"
                    className="merchant-text-danger"
                    onClick={() => {
                      setSections(sections.filter((_, i) => i !== index));
                      setDirty(true);
                    }}
                  >
                    <Trash2 size={15} />
                    Remove section
                  </button>
                </div>
              </details>
            ))}
            <label className="merchant-panel merchant-add-section">
              Add a section
              <select
                value=""
                disabled={sections.length >= 12}
                onChange={(e) => {
                  const type = e.target.value as HomeSectionType;
                  if (!type) return;
                  setSections([
                    ...sections,
                    {
                      id: `section-${crypto.randomUUID().slice(0, 8)}`,
                      type,
                      title: sectionNames[type],
                      isVisible: true,
                      order: sections.length,
                      limit: 8,
                      items: [],
                    },
                  ]);
                  setDirty(true);
                }}
              >
                <option value="">Choose a section…</option>
                {Object.entries(sectionNames)
                  .filter(
                    ([type]) =>
                      type !== 'catalog' ||
                      (target !== 'home' && !sections.some((section) => section.type === 'catalog'))
                  )
                  .map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <aside className="merchant-panel merchant-editor-tip">
            <span className="merchant-eyebrow">A LITTLE GUIDANCE</span>
            <h2>Make it feel like your shop.</h2>
            <p>
              Start with a welcoming banner, show a few favourite products, and share what makes
              your business special.
            </p>
            <hr />
            <p>
              Product names, photos, prices and stock come from your catalog. Edit them in Products.
            </p>
            <Link href="/dashboard/products">Open product catalog →</Link>
            <p>Save changes, then preview your store to see them live.</p>
          </aside>
        </div>
      )}
      {tab === 'Brand & announcement' && (
        <section className="merchant-panel merchant-form merchant-editor-form">
          <h2>Your store’s first impression</h2>
          <label>
            Store name
            <input
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Store description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <label>
            Logo URL
            <input value={logo} onChange={(e) => setLogo(e.target.value)} />
          </label>
          <label>
            Store design
            <select
              value={theme.template || 'classic'}
              onChange={(e) =>
                setTheme({
                  ...theme,
                  template: e.target.value as 'classic' | 'chai' | 'sanctuary',
                })
              }
            >
              <option value="classic">Classic — versatile catalog</option>
              <option value="chai">Editorial — warm, story led</option>
              <option value="sanctuary">Sanctuary — serene, sacred editorial</option>
            </select>
          </label>
          <label className="merchant-inline-check">
            <input
              type="checkbox"
              checked={topBar.isVisible}
              onChange={(e) => setTopBar({ ...topBar, isVisible: e.target.checked })}
            />
            Show announcement bar
          </label>
          <label>
            Announcement
            <input
              maxLength={300}
              value={topBar.message || ''}
              onChange={(e) => setTopBar({ ...topBar, message: e.target.value })}
            />
          </label>
          <label>
            Brand label (optional)
            <input
              value={topBar.text || ''}
              onChange={(e) => setTopBar({ ...topBar, text: e.target.value })}
            />
          </label>
          <label>
            Announcement background
            <input
              type="color"
              value={topBar.backgroundColor || '#173e35'}
              onChange={(e) => setTopBar({ ...topBar, backgroundColor: e.target.value })}
            />
          </label>
        </section>
      )}
      {tab === 'Navigation' && (
        <section className="merchant-panel merchant-form merchant-editor-form">
          <h2>Help customers find their way</h2>
          <p>
            Add the links that appear at the top of your store. Use your store’s address, such as /
            {store.slug}/products.
          </p>
          {navigation.map((item, index) => (
            <div className="merchant-link-row" key={index}>
              <label>
                Link label
                <input
                  required
                  value={item.label}
                  onChange={(e) =>
                    setNavigation(
                      navigation.map((entry, i) =>
                        i === index ? { ...entry, label: e.target.value } : entry
                      )
                    )
                  }
                />
              </label>
              <label>
                Destination
                <input
                  required
                  value={item.href || ''}
                  onChange={(e) =>
                    setNavigation(
                      navigation.map((entry, i) =>
                        i === index ? { ...entry, href: e.target.value } : entry
                      )
                    )
                  }
                />
              </label>
              <button
                aria-label="Remove navigation link"
                type="button"
                onClick={() => {
                  setNavigation(navigation.filter((_, i) => i !== index));
                  setDirty(true);
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="merchant-secondary"
            onClick={() => {
              setNavigation([
                ...navigation,
                { label: 'New link', href: `/${store.slug}/products` },
              ]);
              setDirty(true);
            }}
          >
            <Plus size={16} />
            Add a link
          </button>
        </section>
      )}
      {tab === 'Footer' && (
        <section className="merchant-panel merchant-form merchant-editor-form">
          <h2>Useful details, right where they belong</h2>
          {footer.sections.map((group, index) => (
            <div className="merchant-footer-group" key={index}>
              <label>
                Group heading
                <input
                  required
                  value={group.title}
                  onChange={(e) =>
                    setFooter({
                      ...footer,
                      sections: footer.sections.map((entry, i) =>
                        i === index ? { ...entry, title: e.target.value } : entry
                      ),
                    })
                  }
                />
              </label>
              {group.links.map((item, linkIndex) => (
                <div key={linkIndex} className="merchant-link-row">
                  <label>
                    Label
                    <input
                      required
                      value={item.label}
                      onChange={(e) =>
                        setFooter({
                          ...footer,
                          sections: footer.sections.map((entry, i) =>
                            i === index
                              ? {
                                  ...entry,
                                  links: entry.links.map((link, j) =>
                                    j === linkIndex ? { ...link, label: e.target.value } : link
                                  ),
                                }
                              : entry
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    Destination
                    <input
                      required
                      value={item.href}
                      onChange={(e) =>
                        setFooter({
                          ...footer,
                          sections: footer.sections.map((entry, i) =>
                            i === index
                              ? {
                                  ...entry,
                                  links: entry.links.map((link, j) =>
                                    j === linkIndex ? { ...link, href: e.target.value } : link
                                  ),
                                }
                              : entry
                          ),
                        })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    aria-label="Remove footer link"
                    onClick={() => {
                      setFooter({
                        ...footer,
                        sections: footer.sections.map((entry, i) =>
                          i === index
                            ? { ...entry, links: entry.links.filter((_, j) => j !== linkIndex) }
                            : entry
                        ),
                      });
                      setDirty(true);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="merchant-secondary"
                onClick={() => {
                  setFooter({
                    ...footer,
                    sections: footer.sections.map((entry, i) =>
                      i === index
                        ? {
                            ...entry,
                            links: [
                              ...entry.links,
                              { label: 'New link', href: `/${store.slug}/contact` },
                            ],
                          }
                        : entry
                    ),
                  });
                  setDirty(true);
                }}
              >
                Add link
              </button>
              <button
                type="button"
                className="merchant-text-danger"
                onClick={() => {
                  setFooter({ ...footer, sections: footer.sections.filter((_, i) => i !== index) });
                  setDirty(true);
                }}
              >
                Remove group
              </button>
            </div>
          ))}
          <button
            type="button"
            className="merchant-secondary"
            onClick={() => {
              setFooter({
                ...footer,
                sections: [...footer.sections, { title: 'Useful links', links: [] }],
              });
              setDirty(true);
            }}
          >
            <Plus size={16} />
            Add a link group
          </button>
          <h3>Bottom links</h3>
          {footer.bottomLinks.map((link, index) => (
            <div key={index} className="merchant-link-row">
              <label>
                Label
                <input
                  required
                  value={link.label}
                  onChange={(e) =>
                    setFooter({
                      ...footer,
                      bottomLinks: footer.bottomLinks.map((item, i) =>
                        i === index ? { ...item, label: e.target.value } : item
                      ),
                    })
                  }
                />
              </label>
              <label>
                Destination
                <input
                  required
                  value={link.href}
                  onChange={(e) =>
                    setFooter({
                      ...footer,
                      bottomLinks: footer.bottomLinks.map((item, i) =>
                        i === index ? { ...item, href: e.target.value } : item
                      ),
                    })
                  }
                />
              </label>
              <button
                type="button"
                aria-label="Remove bottom link"
                onClick={() => {
                  setFooter({
                    ...footer,
                    bottomLinks: footer.bottomLinks.filter((_, i) => i !== index),
                  });
                  setDirty(true);
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="merchant-secondary"
            onClick={() => {
              setFooter({
                ...footer,
                bottomLinks: [
                  ...footer.bottomLinks,
                  { label: 'Privacy policy', href: `/${store.slug}/privacy-policy` },
                ],
              });
              setDirty(true);
            }}
          >
            Add bottom link
          </button>
          <label>
            Copyright line
            <input
              value={footer.copyright}
              onChange={(e) => setFooter({ ...footer, copyright: e.target.value })}
            />
          </label>
        </section>
      )}
      {dirty && (
        <div className="merchant-save-bar">
          <span>You have unsaved changes</span>
          <button className="merchant-primary" disabled={update.isPending}>
            {update.isPending ? 'Saving…' : 'Save changes'}
            <Save size={16} />
          </button>
        </div>
      )}
    </form>
  );
}
