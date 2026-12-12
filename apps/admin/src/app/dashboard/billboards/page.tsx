'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Plus, Image as ImageIcon, Pencil, Trash2, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { useSelectedStore } from '@/contexts/store-context';
import { useBillboards, useDeleteBillboard } from '@/hooks/useBillboards';
import { useCategories } from '@/hooks/useCategories';
import type { Billboard } from '@repo/types';
export default function Banners() {
  const { store, selectedStoreId } = useSelectedStore();
  const { data, isLoading, error } = useBillboards(selectedStoreId || '', 1, 100);
  const { data: categories } = useCategories(selectedStoreId || '');
  const remove = useDeleteBillboard(selectedStoreId || '', '');
  const [search, setSearch] = useState('');
  const banners: Billboard[] = (data?.data || []).filter((banner: Billboard) =>
    banner.title.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <div>
      <div className="merchant-page-heading">
        <div>
          <span className="merchant-eyebrow">YOUR IMAGES, CONNECTED TO YOUR STORE</span>
          <h1>Banners.</h1>
          <p>Create once. Choose where it appears. Update every connected page from here.</p>
        </div>
        <Link className="merchant-primary" href="/dashboard/billboards/new">
          <Plus size={17} />
          Create a banner
        </Link>
      </div>
      <div className="merchant-panel merchant-banner-explainer">
        <ImageIcon size={22} />
        <div>
          <strong>Every banner has a place.</strong>
          <p>
            The labels below show where a banner is connected. Visibility also follows the section’s
            show/hide setting in the storefront editor. Product photos are managed in Products;
            collection tiles in Collections.
          </p>
        </div>
        <Link href="/dashboard/storefront">Arrange page sections →</Link>
      </div>
      <label className="merchant-banner-search">
        Find a banner
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search your banner library"
        />
      </label>
      {isLoading ? (
        <div className="merchant-empty">Loading banners…</div>
      ) : error ? (
        <p role="alert" className="merchant-error">
          Couldn’t load banners. Refresh to try again.
        </p>
      ) : !banners.length ? (
        <div className="merchant-panel merchant-empty">
          <ImageIcon size={32} />
          <h2>Your banner library starts here.</h2>
          <p>Create a banner and choose the homepage, all products, or a category page.</p>
          <Link href="/dashboard/billboards/new">Create your first banner →</Link>
        </div>
      ) : (
        <div className="merchant-banner-library">
          {banners.map((banner) => {
            const places = [
              ...(banner.placements?.home
                ? [{ id: 'home', label: 'Homepage', path: `/${store?.slug}` }]
                : []),
              ...(banner.placements?.catalog
                ? [{ id: 'catalog', label: 'All products', path: `/${store?.slug}/products` }]
                : []),
              ...(banner.placements?.categoryIds || [])
                .map((id) => {
                  const category = categories?.data?.find(
                    (item: { _id: string }) => item._id === id
                  );
                  if (!category?.slug) return null;
                  return {
                    id,
                    label: category.name || 'Category',
                    path: `/${store?.slug}/category/${category.slug}`,
                  };
                })
                .filter(
                  (item): item is { id: string; label: string; path: string } => Boolean(item)
                ),
            ];
            return (
              <article className="merchant-panel merchant-library-card" key={banner._id}>
                <img src={banner.imageUrl} alt={banner.title} />
                <div className="merchant-library-copy">
                  <span className={`merchant-banner-status ${banner.isActive ? '' : 'is-hidden'}`}>
                    {banner.isActive ? <Eye size={13} /> : <EyeOff size={13} />}{' '}
                    {banner.isActive ? 'Enabled' : 'Hidden everywhere'}
                  </span>
                  <h2>{banner.title}</h2>
                  {banner.subtitle && <p>{banner.subtitle}</p>}
                  <div className="merchant-placement-chips">
                    {places.length ? (
                      places.map((place) => (
                        <Link key={place.id} href={`/dashboard/storefront?page=${place.id}`}>
                          {place.label} ↗
                        </Link>
                      ))
                    ) : (
                      <span>Library only · not assigned to a page</span>
                    )}
                  </div>
                  <div className="merchant-library-actions">
                    <Link href={`/dashboard/billboards/${banner._id}/edit`}>
                      <Pencil size={14} />
                      Edit banner & placements
                    </Link>
                    {places.length > 0 && (
                      <a
                        aria-label={`Preview ${banner.title}`}
                        href={`${process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000'}${places[0].path}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <ExternalLink size={15} />
                      </a>
                    )}
                    <button
                      type="button"
                      aria-label={`Delete ${banner.title}`}
                      disabled={remove.isPending}
                      onClick={() => {
                        if (
                          window.confirm(
                            'Delete this banner? Its connected placements will stop displaying the image.'
                          )
                        )
                          remove.mutate(banner._id);
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
