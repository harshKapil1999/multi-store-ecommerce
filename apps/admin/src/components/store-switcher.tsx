'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Check, ChevronsUpDown, Plus, Settings2, Store as StoreIcon } from 'lucide-react';
import { useSelectedStore } from '@/contexts/store-context';

export function StoreSwitcher() {
  const { store, stores, setSelectedStoreId } = useSelectedStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function handleSelectStore(nextId: string) {
    setOpen(false);
    if (nextId === store?._id) return;
    setSelectedStoreId(nextId);

    // If currently inside a single-resource subpage of the previous store, route cleanly
    if (/^\/dashboard\/stores\/[^/]+\/edit/.test(pathname)) {
      router.push(`/dashboard/stores/${nextId}/edit`);
    } else if (/^\/dashboard\/(products|categories|billboards|pages|orders|customers)\/.+/.test(pathname)) {
      const section = pathname.split('/')[2];
      router.push(`/dashboard/${section}`);
    } else if (pathname.startsWith('/dashboard/storefront')) {
      router.push('/dashboard/storefront');
    }
  }

  return (
    <div className="merchant-switcher" ref={containerRef}>
      <button
        type="button"
        className="merchant-store-identity merchant-switcher-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label="Switch active store"
      >
        <span className="merchant-store-icon">
          {store?.logo ? (
            <img src={store.logo} alt="" className="merchant-store-thumb" />
          ) : (
            <StoreIcon size={17} />
          )}
        </span>
        <div className="merchant-switcher-copy">
          <strong>{store?.name || 'Create a store'}</strong>
          <small>
            {store ? (
              <>
                <i className={store.isActive && !store.platformSuspended ? 'is-live' : ''} />
                <span>
                  {store.platformSuspended
                    ? 'Suspended'
                    : store.isActive
                      ? `/${store.slug}`
                      : 'Paused'}
                </span>
              </>
            ) : (
              <span>Let’s get you set up</span>
            )}
          </small>
        </div>
        <ChevronsUpDown size={15} className="merchant-switcher-chevron" />
      </button>

      {open && (
        <div className="merchant-switcher-menu" role="listbox" aria-label="Your stores">
          <div className="merchant-switcher-header">
            <span>Your stores</span>
            <span>{stores.length}</span>
          </div>
          <div className="merchant-switcher-list">
            {stores.map((item) => {
              const selected = item._id === store?._id;
              return (
                <button
                  key={item._id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`merchant-switcher-option ${selected ? 'is-selected' : ''}`}
                  onClick={() => handleSelectStore(item._id)}
                >
                  <span className="merchant-store-icon merchant-store-icon-sm">
                    {item.logo ? (
                      <img src={item.logo} alt="" className="merchant-store-thumb" />
                    ) : (
                      <StoreIcon size={14} />
                    )}
                  </span>
                  <span className="merchant-switcher-option-copy">
                    <strong>{item.name}</strong>
                    <small>
                      /{item.slug} ·{' '}
                      {item.platformSuspended
                        ? 'Suspended'
                        : item.isActive
                          ? 'Live'
                          : 'Paused'}
                    </small>
                  </span>
                  {selected && <Check size={15} className="merchant-switcher-check" />}
                </button>
              );
            })}
          </div>
          <div className="merchant-switcher-actions">
            <Link href="/dashboard/stores/new" onClick={() => setOpen(false)}>
              <Plus size={14} />
              Create new store
            </Link>
            <Link href="/dashboard/stores" onClick={() => setOpen(false)}>
              <Settings2 size={14} />
              Manage all stores
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
