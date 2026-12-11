'use client';
import {
  createContext,
  ReactNode,
  useCallback,
  useState,
  useEffect,
  useRef,
  Fragment,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  role: string;
}
export interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: AuthUser | null) => void;
}
export function notifyMerchantSessionChanged() {
  localStorage.setItem('merchant-session-version', String(Date.now()));
}
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, updateUser] = useState<AuthUser | null>(null);
  const queryClient = useQueryClient();
  const currentIdentity = useRef<string | null>(null);
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === 'merchant-session-version') {
        queryClient.clear();
        updateUser(null);
        window.location.reload();
      }
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, [queryClient]);
  const setUser = useCallback(
    (next: AuthUser | null) => {
      const identity = next ? `${next.id}:${next.role}` : null;
      if (currentIdentity.current !== identity) {
        queryClient.clear();
        currentIdentity.current = identity;
      }
      if (typeof window !== 'undefined') localStorage.removeItem('selected_store_id');
      updateUser((current) =>
        current?.id === next?.id &&
        current?.role === next?.role &&
        current?.name === next?.name &&
        current?.email === next?.email
          ? current
          : next
      );
    },
    [queryClient]
  );
  return (
    <AuthContext.Provider value={{ user, isLoading: false, isAuthenticated: !!user, setUser }}>
      <Fragment key={user?.id || 'signed-out'}>{children}</Fragment>
    </AuthContext.Provider>
  );
}
