'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Store } from 'lucide-react';
import { DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { useCreateStore } from '@/hooks/useStores';
import { useSelectedStore } from '@/contexts/store-context';
import { useAuth } from '@/hooks/useAuth';
export default function Onboarding() {
  const { user } = useAuth();
  const { store } = useSelectedStore();
  const router = useRouter();
  const create = useCreateStore();
  const [name, setName] = useState(''),
    [slug, setSlug] = useState(''),
    [description, setDescription] = useState(''),
    [address, setAddress] = useState(''),
    [phone, setPhone] = useState(''),
    [error, setError] = useState('');
  if (store)
    return (
      <div className="merchant-empty">
        <Check size={36} />
        <h1>Your store is ready</h1>
        <p>{store.name} is already connected to this account.</p>
        <button className="merchant-primary" onClick={() => router.replace('/dashboard')}>
          Open my store
        </button>
      </div>
    );
  return (
    <div className="merchant-onboarding">
      <span className="merchant-eyebrow">WELCOME TO YOUR NEXT CHAPTER</span>
      <h1>Let’s open your store.</h1>
      <p>Tell us a little about your business. You can change these details anytime.</p>
      <div className="merchant-onboarding-grid">
        <form
          className="merchant-panel merchant-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setError('');
            try {
              await create.mutateAsync({
                name,
                slug,
                description,
                commerce: {
                  ...DEFAULT_COMMERCE_SETTINGS,
                  businessName: name,
                  supportEmail: user!.email,
                  supportPhone: phone,
                  businessAddress: address,
                },
              });
              router.replace('/dashboard');
            } catch (err: any) {
              setError(err.response?.data?.message || 'Unable to create your store');
            }
          }}
        >
          <label>
            Store name
            <input
              required
              maxLength={120}
              placeholder="e.g. Palampur Chai"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSlug(
                  e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-|-$/g, '')
                );
              }}
            />
          </label>
          <label>
            Store address
            <input
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength={140}
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
            <small>Your shop will be available at /{slug || 'your-store'}.</small>
          </label>
          <label>
            A short introduction
            <textarea
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What makes your store special?"
            />
          </label>
          <label>
            Business address
            <textarea
              required
              maxLength={500}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Shown to customers in store information"
            />
          </label>
          <label>
            Support phone (optional)
            <input
              maxLength={30}
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          {error && (
            <p role="alert" className="merchant-error">
              {error}
            </p>
          )}
          <button className="merchant-primary" disabled={create.isPending}>
            {create.isPending ? 'Preparing your store…' : 'Create my store'}
            <ArrowRight size={17} />
          </button>
        </form>
        <aside className="merchant-panel merchant-onboarding-note">
          <Store size={32} />
          <h2>A thoughtful start, ready for you.</h2>
          <p>
            We’ll prepare your homepage, product catalog, shopping bag, checkout, customer account
            and six essential information pages.
          </p>
          {[
            'About your business',
            'Contact and support',
            'Shipping and delivery',
            'Returns and refunds',
            'Privacy policy',
            'Terms and conditions',
          ].map((item) => (
            <div key={item}>
              <Check size={16} />
              {item}
            </div>
          ))}
          <small>
            Add your products and review your store details before sharing it with customers.
          </small>
        </aside>
      </div>
    </div>
  );
}
