'use client';
import Link from 'next/link';
import { useBillboards } from '@/hooks/useBillboards';
import type { Billboard } from '@repo/types';
import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
interface BillboardSelectProps {
  storeId: string;
  value?: string[];
  onChange: (ids: string[]) => void;
  label?: string;
  max?: number;
}
export function BillboardSelect({
  storeId,
  value = [],
  onChange,
  label = 'Choose banners from your library',
  max = 12,
}: BillboardSelectProps) {
  const { data, isLoading, error, refetch } = useBillboards(storeId, 1, 100);
  const banners: Billboard[] = data?.data || [];
  const move = (index: number, direction: number) => {
    const next = [...value];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    onChange(next);
  };
  return (
    <fieldset className="merchant-banner-picker">
      <legend>{label}</legend>
      <div className="merchant-banner-picker-heading">
        <span>
          {value.length} selected ·{' '}
          {max === 1 ? 'Choose one image' : 'Selection order is display order'}
        </span>
        <button type="button" aria-label="Refresh banner library" onClick={() => refetch()}>
          <RefreshCw size={14} />
        </button>
        <Link href="/dashboard/billboards/new" target="_blank">
          Create a banner ↗
        </Link>
      </div>
      {isLoading ? (
        <p>Loading your banners…</p>
      ) : error ? (
        <p role="alert">Unable to load banners. Refresh to try again.</p>
      ) : !banners.length ? (
        <p>No banners yet. Create a banner, then refresh this library to select it.</p>
      ) : (
        <div className="merchant-banner-options">
          {banners.map((banner) => (
            <label key={banner._id} className={value.includes(banner._id) ? 'is-selected' : ''}>
              <img src={banner.imageUrl} alt="" />
              <div>
                <input
                  type="checkbox"
                  aria-label={`Use banner: ${banner.title}`}
                  checked={value.includes(banner._id)}
                  disabled={!value.includes(banner._id) && max > 1 && value.length >= max}
                  onChange={() =>
                    onChange(
                      value.includes(banner._id)
                        ? value.filter((id) => id !== banner._id)
                        : max === 1
                          ? [banner._id]
                          : [...value, banner._id]
                    )
                  }
                />
                <strong>{banner.title}</strong>
                <small>
                  {banner.isActive
                    ? 'Visible when the section is shown'
                    : 'Hidden in banner library'}
                </small>
              </div>
            </label>
          ))}
        </div>
      )}
      {value.length > 0 && (
        <ol className="merchant-banner-order">
          {value.map((id, index) => {
            const banner = banners.find((item) => item._id === id);
            return (
              <li key={id}>
                <span>
                  {index + 1}. {banner?.title || 'Missing banner — choose a replacement'}
                </span>
                {index > 0 && (
                  <button
                    type="button"
                    aria-label={`Move selected banner ${index + 1} earlier`}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowLeft size={14} />
                  </button>
                )}
                {index < value.length - 1 && (
                  <button
                    type="button"
                    aria-label={`Move selected banner ${index + 1} later`}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowRight size={14} />
                  </button>
                )}
                <button type="button" onClick={() => onChange(value.filter((item) => item !== id))}>
                  Remove
                </button>
                {banner && (
                  <Link href={`/dashboard/billboards/${id}/edit`} target="_blank">
                    Edit banner ↗
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </fieldset>
  );
}
