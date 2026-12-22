'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Sparkles, Store } from 'lucide-react';
import { DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { useCreateStore } from '@/hooks/useStores';
import { useSelectedStore } from '@/contexts/store-context';
import { useAuth } from '@/hooks/useAuth';

type TemplateOption = {
  id: 'classic' | 'chai' | 'sanctuary';
  name: string;
  tagline: string;
  swatches: [string, string, string];
};

const TEMPLATES: TemplateOption[] = [
  {
    id: 'classic',
    name: 'Classic',
    tagline: 'Clean, versatile modern catalog for any brand.',
    swatches: ['#111827', '#ffffff', '#6366f1'],
  },
  {
    id: 'chai',
    name: 'Editorial',
    tagline: 'Warm, botanical story-led storefront.',
    swatches: ['#173e35', '#f7f4ec', '#a55d36'],
  },
  {
    id: 'sanctuary',
    name: 'Sanctuary',
    tagline: 'Serene heritage & spiritual editorial.',
    swatches: ['#2c1810', '#faf5ec', '#b8893a'],
  },
];

export function CreateStoreForm({ mode = 'additional' }: { mode?: 'onboarding' | 'additional' }) {
  const { user } = useAuth();
  const { stores, setSelectedStoreId } = useSelectedStore();
  const router = useRouter();
  const create = useCreateStore();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [template, setTemplate] = useState<'classic' | 'chai' | 'sanctuary'>('classic');
  const [description, setDescription] = useState('');
  const [supportEmail, setSupportEmail] = useState(user?.email || '');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  const isFirstStore = mode === 'onboarding' && stores.length === 0;

  return (
    <div className="merchant-onboarding">
      {!isFirstStore && (
        <Link href="/dashboard/stores" className="merchant-back-link">
          <ArrowLeft size={15} />
          Back to all stores
        </Link>
      )}
      <span className="merchant-eyebrow">
        {isFirstStore ? 'WELCOME TO YOUR NEXT CHAPTER' : 'EXPAND YOUR WORKSPACE'}
      </span>
      <h1>{isFirstStore ? 'Let’s open your first store.' : 'Launch a new storefront.'}</h1>
      <p>
        {isFirstStore
          ? 'Tell us a little about your business. You can change these details anytime.'
          : 'Create another isolated storefront under your account — with its own design, catalog, orders, and pages.'}
      </p>

      <div className="merchant-onboarding-grid">
        <form
          className="merchant-panel merchant-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setError('');
            try {
              const created = await create.mutateAsync({
                name: name.trim(),
                slug: slug.trim().toLowerCase(),
                description: description.trim(),
                theme: { template },
                commerce: {
                  ...DEFAULT_COMMERCE_SETTINGS,
                  businessName: name.trim(),
                  supportEmail: (supportEmail || user?.email || '').trim(),
                  supportPhone: phone.trim(),
                  businessAddress: address.trim(),
                },
              });
              const createdId = created?.data?._id;
              if (createdId) {
                setSelectedStoreId(createdId);
              }
              router.replace('/dashboard');
            } catch (err: any) {
              setError(err.response?.data?.message || 'Unable to create your store');
            }
          }}
        >
          <div className="merchant-field-row">
            <label>
              Store name
              <input
                required
                maxLength={120}
                placeholder="e.g. Himalayan Craft"
                value={name}
                onChange={(e) => {
                  const next = e.target.value;
                  setName(next);
                  if (!slugTouched) {
                    setSlug(
                      next
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '')
                    );
                  }
                }}
              />
            </label>
            <label>
              Store URL slug
              <input
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                maxLength={140}
                placeholder="himalayan-craft"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                }}
              />
              <small>Live at shop.crabtile.com/{slug || 'your-store'}</small>
            </label>
          </div>

          <div>
            <span className="merchant-field-label">Storefront design theme</span>
            <div className="merchant-template-grid">
              {TEMPLATES.map((item) => {
                const selected = template === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`merchant-template-card ${selected ? 'is-selected' : ''}`}
                    onClick={() => setTemplate(item.id)}
                    aria-pressed={selected}
                  >
                    <div className="merchant-template-swatches">
                      {item.swatches.map((hex) => (
                        <span key={hex} style={{ backgroundColor: hex }} />
                      ))}
                      {selected && <Check size={14} className="merchant-template-check" />}
                    </div>
                    <strong>{item.name}</strong>
                    <small>{item.tagline}</small>
                  </button>
                );
              })}
            </div>
          </div>

          <label>
            Short introduction
            <textarea
              maxLength={1000}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What makes this store special?"
            />
          </label>

          <div className="merchant-field-row">
            <label>
              Customer support email
              <input
                required
                type="email"
                maxLength={254}
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                placeholder="shop@crabtile.com"
              />
            </label>
            <label>
              Support phone (optional)
              <input
                maxLength={30}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 ..."
              />
            </label>
          </div>

          <label>
            Business address
            <textarea
              required
              rows={2}
              maxLength={500}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Shown to customers in store policies & footer"
            />
          </label>

          {error && (
            <p role="alert" className="merchant-error">
              {error}
            </p>
          )}

          <button className="merchant-primary" disabled={create.isPending}>
            {create.isPending ? 'Preparing your storefront…' : 'Create storefront'}
            <ArrowRight size={17} />
          </button>
        </form>

        <aside className="merchant-panel merchant-onboarding-note">
          <div className="merchant-onboarding-icon">
            {isFirstStore ? <Store size={22} /> : <Sparkles size={22} />}
          </div>
          <h2>Ready in seconds, isolated by design.</h2>
          <p>
            Every storefront you create gets its own independent catalog, banners, checkout settings,
            customer orders, and starter pages — all switchable from your sidebar.
          </p>
          {[
            'Dedicated storefront URL & SEO metadata',
            'Isolated products, collections & inventory',
            'Independent orders, customers & payments',
            'Six pre-configured policy & info pages',
            'Instant switching between all your stores',
          ].map((item) => (
            <div key={item}>
              <Check size={15} />
              <span>{item}</span>
            </div>
          ))}
          <small>
            You can switch themes, edit sections, pause, or update business settings anytime.
          </small>
        </aside>
      </div>
    </div>
  );
}
