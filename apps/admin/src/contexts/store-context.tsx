'use client';
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, ReactNode } from 'react';
import { useStores } from '@/hooks/useStores';
import { useAuth } from '@/hooks/useAuth';
import type { Store } from '@repo/types';

interface StoreContextType {
  stores: Store[];
  selectedStoreId: string | null;
  store: Store | null;
  setSelectedStoreId: (storeId: string) => void;
  isLoading: boolean;
  error: Error | null;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);
const STORE_SELECT_EVENT = 'crabtile-store-selection-changed';
const storageKeyFor = (userId: string) => `crabtile-active-store:${userId}`;

function subscribeStoreSelection(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener('storage', handler);
  window.addEventListener(STORE_SELECT_EVENT, handler);
  return () => {
    window.removeEventListener('storage', handler);
    window.removeEventListener(STORE_SELECT_EVENT, handler);
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { data, isLoading, error } = useStores(1, 100);
  const stores = useMemo(() => (data?.data as Store[] | undefined) || [], [data]);
  const userId = user?.id || '';

  const persistedId = useSyncExternalStore(
    subscribeStoreSelection,
    () => {
      if (!userId || typeof window === 'undefined') return null;
      try {
        return window.localStorage.getItem(storageKeyFor(userId));
      } catch {
        return null;
      }
    },
    () => null
  );

  // Only ever resolve a store that exists in the authenticated owner's /stores/admin response.
  const store = useMemo(() => {
    if (!stores.length) return null;
    if (persistedId) {
      const matched = stores.find((item) => item._id === persistedId);
      if (matched) return matched;
    }
    return stores[0] || null;
  }, [stores, persistedId]);

  const setSelectedStoreId = useCallback(
    (storeId: string) => {
      if (!userId || typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(storageKeyFor(userId), storeId);
      } catch {
        /* ignore storage quota errors */
      }
      window.dispatchEvent(new Event(STORE_SELECT_EVENT));
    },
    [userId]
  );

  return (
    <StoreContext.Provider
      value={{
        stores,
        selectedStoreId: store?._id || null,
        store,
        setSelectedStoreId,
        isLoading,
        error,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useSelectedStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useSelectedStore must be used within a StoreProvider');
  return context;
}
