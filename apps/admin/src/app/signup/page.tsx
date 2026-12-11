'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Store, ArrowRight } from 'lucide-react';
import { sendMerchantCode, registerMerchant } from '@/lib/actions/auth';
import { notifyMerchantSessionChanged } from '@/contexts/auth-context';
import { useAuth } from '@/hooks/useAuth';
export default function Signup() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [name, setName] = useState(''),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [otp, setOtp] = useState('');
  return (
    <main className="merchant-auth">
      <aside>
        <Link href="/" className="merchant-brand">
          <Store size={24} /> Crabtile
        </Link>
        <div>
          <span className="merchant-eyebrow">YOUR BUSINESS, ONLINE</span>
          <h1>
            A home for
            <br />
            your next chapter.
          </h1>
          <p>
            Bring your products, your story and your customers together. We’ll help you set up the
            rest.
          </p>
          <div className="merchant-auth-points">
            <span>01 · Create your account</span>
            <span>02 · Make your store yours</span>
            <span>03 · Add products and start selling</span>
          </div>
        </div>
        <small>One account. One store. Everything you need.</small>
      </aside>
      <section>
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setError('');
            setBusy(true);
            try {
              if (!sent) {
                const result = await sendMerchantCode(email);
                if (result.error) setError(result.error);
                else setSent(true);
              } else {
                const result = await registerMerchant({ name, email, password, otp });
                if (!result.success) setError(result.error || 'Please try again');
                else {
                  setUser(result.user!);
                  notifyMerchantSessionChanged();
                  router.replace('/dashboard/onboarding');
                }
              }
            } finally {
              setBusy(false);
            }
          }}
          className="merchant-auth-form"
        >
          <span className="merchant-eyebrow">LET’S GET STARTED</span>
          <h2>{sent ? 'Check your inbox' : 'Create your merchant account'}</h2>
          <p>
            {sent
              ? `Enter the six digit code sent to ${email}.`
              : 'Set up your own store in a few simple steps.'}
          </p>
          {!sent ? (
            <>
              <label>
                Your name
                <input
                  required
                  autoComplete="name"
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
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
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <small>Use at least 12 characters.</small>
              </label>
            </>
          ) : (
            <label>
              Verification code
              <input
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
              />
            </label>
          )}
          {error && (
            <p role="alert" className="merchant-error">
              {error}
            </p>
          )}
          <button className="merchant-primary" disabled={busy}>
            {busy ? 'Please wait…' : sent ? 'Create account' : 'Send verification code'}
            <ArrowRight size={17} />
          </button>
          {sent && (
            <button
              type="button"
              className="merchant-secondary"
              disabled={busy}
              onClick={() => {
                setSent(false);
                setOtp('');
              }}
            >
              Change email or request a new code
            </button>
          )}
          <p>
            Already have an account? <Link href="/login">Sign in</Link>
          </p>
        </form>
      </section>
    </main>
  );
}
