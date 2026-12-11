'use client';
import { useSelectedStore } from '@/contexts/store-context';
import { Store } from 'lucide-react';
export function StoreSwitcher() {
  const { store } = useSelectedStore();
  return (
    <div className="merchant-store-identity">
      <span className="merchant-store-icon">
        <Store size={18} />
      </span>
      <div>
        <strong>{store?.name || 'Your new store'}</strong>
        <small>
          {store
            ? store.platformSuspended
              ? 'Platform review required'
              : store.isActive
                ? 'Store is live'
                : 'Store is paused'
            : 'Let’s get you set up'}
          {store && <i className={store.isActive && !store.platformSuspended ? 'is-live' : ''} />}
        </small>
      </div>
    </div>
  );
}
