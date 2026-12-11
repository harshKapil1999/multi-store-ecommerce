'use client';
import { createContext, useContext, ReactNode } from 'react';
import { useStores } from '@/hooks/useStores';
import type { Store } from '@repo/types';
interface StoreContextType {
  selectedStoreId: string | null;
  store: Store | null;
  isLoading: boolean;
  error: Error | null;
}
const StoreContext = createContext<StoreContextType | undefined>(undefined);
export function StoreProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, error } = useStores(1, 100);
  const store = (data?.data?.[0] as Store | undefined) || null;
  // Store context comes exclusively from the authenticated owner's response.
  // Browser storage and URL parameters never choose a different account's store.
  return (
    <StoreContext.Provider
      value={{
        selectedStoreId: store?._id || null,
        store,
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
