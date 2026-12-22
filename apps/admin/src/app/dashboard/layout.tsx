'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Menu,
  X,
  Home,
  Package,
  Grid3x3,
  Image,
  ShoppingBag,
  LogOut,
  Loader2,
  FileText,
  Moon,
  Sun,
  User,
  Users,
  CreditCard,
  Settings,
  Paintbrush,
  ExternalLink,
  Store,
  Mail,
} from 'lucide-react';
import { notifyMerchantSessionChanged } from '@/contexts/auth-context';
import { useAuth } from '@/hooks/useAuth';
import { useSelectedStore } from '@/contexts/store-context';
import { useTheme } from '@/contexts/theme-context';
import { logoutAction } from '@/lib/actions/auth';
import { getClientSession } from '@/lib/session-client';
import { signOutAdminFromFirebase } from '@/lib/firebase/client';
import { StoreSwitcher } from '@/components/store-switcher';
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false),
    [checked, setChecked] = useState(false);
  const { user, setUser } = useAuth();
  const { store, stores, isLoading, error } = useSelectedStore();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    let active = true;
    getClientSession().then((session) => {
      if (!active) return;
      if (session) setUser(session);
      else router.replace('/login');
      setChecked(true);
    });
    return () => {
      active = false;
    };
  }, [setUser, router]);
  useEffect(() => {
    if (
      checked &&
      user &&
      !isLoading &&
      !error &&
      !store &&
      !pathname.includes('/onboarding') &&
      !pathname.includes('/stores/new')
    )
      router.replace('/dashboard/onboarding');
  }, [checked, user, isLoading, error, store, pathname, router]);
  if (!checked || !user || isLoading)
    return (
      <div className="merchant-loading">
        <Loader2 className="animate-spin" />
        <p>Opening your store…</p>
      </div>
    );
  if (error)
    return (
      <div className="merchant-empty">
        <h1>We couldn’t open your store</h1>
        <p>Please try again in a moment.</p>
        <button className="merchant-primary" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  if (!store && !pathname.includes('/onboarding') && !pathname.includes('/stores/new'))
    return (
      <div className="merchant-loading">
        <Loader2 className="animate-spin" />
      </div>
    );
  const groups = [
    {
      label: 'YOUR BUSINESS',
      items: [
        { name: 'Overview', href: '/dashboard', icon: Home },
        { name: 'Orders', href: '/dashboard/orders', icon: ShoppingBag },
        { name: 'Products', href: '/dashboard/products', icon: Package },
        { name: 'Collections', href: '/dashboard/categories', icon: Grid3x3 },
        { name: 'Customers', href: '/dashboard/customers', icon: Users },
        { name: 'Payments', href: '/dashboard/transactions', icon: CreditCard },
      ],
    },
    {
      label: 'YOUR ONLINE STORE',
      items: [
        { name: 'Storefront editor', href: '/dashboard/storefront', icon: Paintbrush },
        { name: 'Banners', href: '/dashboard/billboards', icon: Image },
        { name: 'Pages & policies', href: '/dashboard/pages', icon: FileText },
        { name: 'Email subscribers', href: '/dashboard/subscribers', icon: Mail },
        {
          name: stores.length > 1 ? `Stores (${stores.length})` : 'Stores & settings',
          href: '/dashboard/stores',
          icon: Settings,
        },
      ],
    },
  ];
  async function logout() {
    setUser(null);
    try {
      await signOutAdminFromFirebase();
    } catch {}
    await logoutAction();
    notifyMerchantSessionChanged();
    router.replace('/login');
  }
  return (
    <div className="merchant-app">
      {open && (
        <button
          className="merchant-scrim"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={`merchant-sidebar print:hidden ${open ? 'is-open' : ''}`}>
        <Link href="/dashboard" className="merchant-brand">
          <span>
            <Store size={21} />
          </span>
          Crabtile<small>MERCHANT</small>
        </Link>
        <button
          className="merchant-mobile-close"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        >
          <X size={20} />
        </button>
        <div className="merchant-sidebar-store">
          <StoreSwitcher />
        </div>
        <nav aria-label="Dashboard navigation">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="merchant-nav-label">{group.label}</p>
              {group.items.map((item) => (
                <Link
                  aria-current={
                    (
                      item.href === '/dashboard'
                        ? pathname === item.href
                        : pathname.startsWith(item.href)
                    )
                      ? 'page'
                      : undefined
                  }
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={
                    (
                      item.href === '/dashboard'
                        ? pathname === item.href
                        : pathname.startsWith(item.href)
                    )
                      ? 'is-active'
                      : ''
                  }
                >
                  <item.icon size={18} />
                  {item.name}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="merchant-sidebar-bottom">
          <Link href="/dashboard/profile" onClick={() => setOpen(false)}>
            <User size={17} />
            Account settings
          </Link>
          <button onClick={logout}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>
      <div className="merchant-main">
        <header className="merchant-topbar print:hidden">
          <div>
            <button
              className="merchant-menu"
              aria-label="Open navigation"
              onClick={() => setOpen(true)}
            >
              <Menu size={22} />
            </button>
            <span className="merchant-topbar-breadcrumb">
              {store ? store.name : 'Workspace'} <span>/</span>{' '}
              <strong>
                {pathname === '/dashboard'
                  ? 'Overview'
                  : pathname.includes('/storefront')
                    ? 'Storefront editor'
                    : pathname.includes('/billboards')
                      ? 'Banners'
                      : pathname.includes('/categories')
                        ? 'Collections'
                        : pathname.includes('/transactions')
                          ? 'Payments'
                          : pathname.includes('/stores/new')
                            ? 'Create store'
                            : pathname.includes('/stores')
                              ? 'Stores & settings'
                              : pathname.includes('/pages')
                                ? 'Pages & policies'
                                : pathname.includes('/subscribers')
                                  ? 'Email subscribers'
                                  : pathname.includes('/profile')
                                    ? 'Account settings'
                                    : pathname.split('/')[2]?.replaceAll('-', ' ')}
              </strong>
            </span>
          </div>
          <div className="merchant-header-actions">
            {store && (
              <a
                className="merchant-preview"
                href={`${process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000'}/${store.slug}`}
                target="_blank"
                rel="noreferrer"
              >
                View store
                <ExternalLink size={14} />
              </a>
            )}
            <button aria-label="Toggle theme" onClick={toggleTheme}>
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <Link
              href="/dashboard/profile"
              className="merchant-avatar"
              aria-label="Account settings"
            >
              {(user.name || user.email).charAt(0).toUpperCase()}
            </Link>
          </div>
        </header>
        <main className="merchant-content">
          {store?.platformSuspended && (
            <div className="merchant-notice">
              Your store is suspended by the platform. Contact platform support to restore access
              for customers.
            </div>
          )}
          {children}
        </main>
        <footer className="merchant-workspace-footer print:hidden">
          Made for your everyday business.<span>Crabtile Merchant</span>
        </footer>
      </div>
    </div>
  );
}
