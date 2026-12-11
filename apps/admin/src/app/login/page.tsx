'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Store, ArrowRight } from 'lucide-react';
import { notifyMerchantSessionChanged } from '@/contexts/auth-context';
import { loginAction } from '@/lib/actions/auth';
import { useAuth } from '@/hooks/useAuth';
import { signInAdminWithEmail, signInAdminWithGoogle } from '@/lib/firebase/client';
export default function Login() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function firebaseSession(google: boolean) {
    const credential = await (google
      ? signInAdminWithGoogle()
      : signInAdminWithEmail(email, password));
    const response = await fetch('/api/auth/firebase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: await credential.user.getIdToken() }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.message || 'Unable to sign in');
    return payload.data.user;
  }
  function finish(user: any) {
    setUser(user);
    notifyMerchantSessionChanged();
    router.replace('/dashboard');
    router.refresh();
  }
  return (
    <main className="merchant-auth">
      <aside>
        <Link href="/" className="merchant-brand">
          <Store size={24} /> Crabtile
        </Link>
        <div>
          <span className="merchant-eyebrow">A LITTLE LESS ADMIN. A LOT MORE POSSIBILITY.</span>
          <h1>
            Your shop.
            <br />
            Your story.
            <br />
            All in one place.
          </h1>
          <p>Products, orders and a storefront that feels like you. Make yourself at home.</p>
        </div>
        <small>Built for the people behind independent businesses.</small>
      </aside>
      <section>
        <form
          className="merchant-auth-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            try {
              const result = await loginAction(email, password);
              if (result.success) finish(result.user);
              else {
                try {
                  finish(await firebaseSession(false));
                } catch {
                  setError(result.error || 'Unable to sign in. Check your email and password.');
                }
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          <span className="merchant-eyebrow">YOUR STORE IS WAITING</span>
          <h2>Welcome back.</h2>
          <p>Sign in to take care of your business.</p>
          <label>
            Email address
            <input
              required
              type="email"
              autoComplete="email"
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
            {busy ? 'Signing in…' : 'Sign in'}
            <ArrowRight size={17} />
          </button>
          <button
            type="button"
            className="merchant-secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError('');
              try {
                finish(await firebaseSession(true));
              } catch (err: any) {
                setError(err.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Continue with Google
          </button>
          <p>
            New here? <Link href="/signup">Create your store</Link>
          </p>
          <Link href="/platform" className="merchant-subtle-link">
            Platform administration
          </Link>
        </form>
      </section>
    </main>
  );
}
