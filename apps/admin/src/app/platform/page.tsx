'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, LogOut, Search, ExternalLink, RefreshCw } from 'lucide-react';
async function platform(path: string, options: RequestInit = {}) {
  const response = await fetch(`/api/platform/${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
  });
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(data.message || 'Unable to complete this action'), {
      status: response.status,
    });
  return data.data;
}
export default function PlatformDashboard() {
  const [administrator, setAdministrator] = useState<any>(null),
    [stores, setStores] = useState<any[]>([]),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [search, setSearch] = useState(''),
    [error, setError] = useState('');
  async function load() {
    setError('');
    setBusy(true);
    try {
      setStores(await platform('stores'));
    } catch (err: any) {
      if (err.status === 401) setAdministrator(null);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    platform('me')
      .then(async (admin) => {
        setAdministrator(admin);
        setStores(await platform('stores'));
      })
      .catch((err) => {
        if (err.status !== 401) setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="merchant-loading">Opening platform administration…</div>;
  if (!administrator)
    return (
      <main className="merchant-auth">
        <aside>
          <Link href="/login" className="merchant-brand">
            <ShieldCheck size={25} />
            Crabtile Platform
          </Link>
          <div>
            <span className="merchant-eyebrow">PLATFORM OPERATIONS</span>
            <h1>
              A clear view
              <br />
              of the bigger picture.
            </h1>
            <p>Manage platform stores and their owners with a separate administrator account.</p>
          </div>
          <small>Platform credentials are stored in the separate platform database.</small>
        </aside>
        <section>
          <form
            className="merchant-auth-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError('');
              try {
                const data = await platform('auth/login', {
                  method: 'POST',
                  body: JSON.stringify({ email, password }),
                });
                setAdministrator(data.administrator);
                setPassword('');
                await load();
              } catch (err: any) {
                setError(err.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <ShieldCheck size={30} />
            <h2>Platform sign in</h2>
            <p>Use your provisioned platform administrator credentials.</p>
            <label>
              Email
              <input
                required
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Password
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && (
              <p role="alert" className="merchant-error">
                {error}
              </p>
            )}
            <button className="merchant-primary" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in to platform'}
            </button>
            <Link href="/login">Merchant sign in →</Link>
          </form>
        </section>
      </main>
    );
  const filtered = stores.filter((store) =>
    `${store.name} ${store.slug} ${store.owner_name || ''} ${store.owner_email || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );
  return (
    <div className="merchant-app" style={{ minHeight: '100vh' }}>
      <header className="merchant-topbar">
        <span className="merchant-brand">
          <ShieldCheck size={23} />
          Crabtile Platform
        </span>
        <button
          className="merchant-secondary"
          onClick={async () => {
            await platform('auth/logout', { method: 'POST' });
            setAdministrator(null);
            setStores([]);
          }}
        >
          <LogOut size={15} />
          Sign out
        </button>
      </header>
      <main className="merchant-content">
        <div className="merchant-page-heading">
          <div>
            <span className="merchant-eyebrow">PLATFORM OPERATIONS</span>
            <h1>Stores & owners.</h1>
            <p>Welcome, {administrator.name}. Manage the businesses on your platform.</p>
          </div>
          <button className="merchant-secondary" disabled={busy} onClick={load}>
            <RefreshCw size={16} />
            Refresh registry
          </button>
        </div>
        <div
          className="merchant-stat-grid"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
        >
          <div className="merchant-panel merchant-stat">
            <div>Stores</div>
            <strong>{stores.length}</strong>
          </div>
          <div className="merchant-panel merchant-stat">
            <div>Live stores</div>
            <strong>{stores.filter((store) => store.active).length}</strong>
          </div>
          <div className="merchant-panel merchant-stat">
            <div>Owners</div>
            <strong>{new Set(stores.map((store) => store.owner_id).filter(Boolean)).size}</strong>
          </div>
        </div>
        {error && (
          <p role="alert" className="merchant-error">
            {error}
          </p>
        )}
        <section className="merchant-panel merchant-form">
          <label>
            <span className="flex gap-2">
              <Search size={15} />
              Find a store or owner
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email or store address"
            />
          </label>
          <div style={{ overflowX: 'auto' }}>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-4">Store</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Manage</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((store) => (
                  <tr key={store.store_id} className="border-b">
                    <td className="py-5 pr-5">
                      <strong>{store.name}</strong>
                      <a
                        className="flex items-center gap-1 text-xs text-muted-foreground mt-1"
                        href={`${process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000'}/${store.slug}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        /{store.slug}
                        <ExternalLink size={12} />
                      </a>
                    </td>
                    <td className="pr-5">
                      <div>{store.owner_name || 'Owner record unavailable'}</div>
                      <small className="text-muted-foreground">
                        {store.owner_email || store.owner_id}
                      </small>
                    </td>
                    <td className="pr-5">{store.active ? 'Live' : 'Paused / suspended'}</td>
                    <td>
                      <button
                        type="button"
                        className="merchant-secondary"
                        disabled={busy}
                        onClick={async () => {
                          const actionLabel = store.active ? 'suspend' : 'restore';
                          if (
                            !window.confirm(
                              `Are you sure you want to ${actionLabel} "${store.name}" (/${store.slug})?`
                            )
                          ) {
                            return;
                          }
                          setBusy(true);
                          setError('');
                          try {
                            await platform(`stores/${store.store_id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ isActive: !store.active }),
                            });
                            await load();
                          } catch (err: any) {
                            setError(err.message);
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        {store.active ? 'Suspend store' : 'Restore access'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && (
              <p className="py-8 text-center text-muted-foreground">No matching stores.</p>
            )}
          </div>
        </section>
        <p className="text-xs text-muted-foreground mt-6">
          Store ownership is read from commerce records. Platform access and management actions use
          the separate platform database.
        </p>
      </main>
    </div>
  );
}
