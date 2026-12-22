'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Settings,
  Paintbrush,
  Truck,
  CreditCard,
  Globe,
  ArrowUpRight,
  Plus,
  Check,
  Store as StoreIcon,
  PauseCircle,
  PlayCircle,
  ExternalLink,
} from 'lucide-react';
import type { Store } from '@repo/types';
import { useSelectedStore } from '@/contexts/store-context';
import { useToggleStore } from '@/hooks/useStores';
import { useAuth } from '@/hooks/useAuth';

const FRONTEND_URL = (process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3000').replace(
  /\/$/,
  ''
);

const TEMPLATE_LABELS: Record<string, string> = {
  classic: 'Classic',
  chai: 'Editorial',
  sanctuary: 'Sanctuary',
};

function StoreManagementCard({
  item,
  isActiveWorkspace,
  onSelect,
  onCustomize,
}: {
  item: Store;
  isActiveWorkspace: boolean;
  onSelect: () => void;
  onCustomize: () => void;
}) {
  const toggle = useToggleStore(item._id);
  const templateLabel = TEMPLATE_LABELS[item.theme?.template || 'classic'] || 'Classic';
  const statusLabel = item.platformSuspended
    ? 'Suspended'
    : item.isActive
      ? 'Live'
      : 'Paused';
  const statusClass = item.platformSuspended
    ? 'is-suspended'
    : item.isActive
      ? 'is-live'
      : 'is-paused';

  return (
    <article className={`merchant-panel merchant-managed-store ${isActiveWorkspace ? 'is-current' : ''}`}>
      <div className="merchant-managed-store-top">
        <div className="merchant-managed-store-brand">
          <span className="merchant-store-icon merchant-store-icon-lg">
            {item.logo ? (
              <img src={item.logo} alt="" className="merchant-store-thumb" />
            ) : (
              <StoreIcon size={20} />
            )}
          </span>
          <div className="min-w-0">
            <div className="merchant-managed-store-title">
              <h2>{item.name}</h2>
              {isActiveWorkspace && <span className="merchant-badge-current">Active</span>}
            </div>
            <p className="merchant-managed-store-slug">
              /{item.slug}
              <span className="merchant-dot-sep">·</span>
              <span>{templateLabel} theme</span>
            </p>
          </div>
        </div>
        <span className={`merchant-status-pill ${statusClass}`}>
          <i />
          {statusLabel}
        </span>
      </div>

      {item.description && (
        <p className="merchant-managed-store-desc">{item.description}</p>
      )}

      <div className="merchant-managed-store-actions">
        {isActiveWorkspace ? (
          <span className="merchant-active-indicator">
            <Check size={14} />
            Selected in workspace
          </span>
        ) : (
          <button type="button" className="merchant-primary merchant-btn-sm" onClick={onSelect}>
            Switch to store
          </button>
        )}

        <button type="button" className="merchant-secondary merchant-btn-sm" onClick={onCustomize}>
          <Paintbrush size={14} />
          Customize
        </button>

        <Link href={`/dashboard/stores/${item._id}/edit`} className="merchant-secondary merchant-btn-sm">
          <Settings size={14} />
          Settings
        </Link>

        <button
          type="button"
          className="merchant-secondary merchant-btn-sm"
          disabled={toggle.isPending || item.platformSuspended}
          onClick={() => toggle.mutate(!item.isActive)}
        >
          {item.isActive ? <PauseCircle size={14} /> : <PlayCircle size={14} />}
          {toggle.isPending ? 'Updating…' : item.isActive ? 'Pause' : 'Open'}
        </button>

        <a
          href={`${FRONTEND_URL}/${item.slug}`}
          target="_blank"
          rel="noreferrer"
          className="merchant-icon-link"
          title={`Visit ${item.name} live storefront`}
        >
          <ExternalLink size={15} />
        </a>
      </div>
    </article>
  );
}

export default function Stores() {
  const { store, stores, setSelectedStoreId } = useSelectedStore();
  const { user } = useAuth();
  const router = useRouter();
  if (!store) return null;

  const options = [
    {
      title: 'Business & store details',
      text: 'Name, legal details, address, contact info and custom domain.',
      icon: Settings,
      href: `/dashboard/stores/${store._id}/edit`,
    },
    {
      title: 'Storefront & branding',
      text: 'Design theme, homepage sections, navigation, announcements and footer.',
      icon: Paintbrush,
      href: '/dashboard/storefront',
    },
    {
      title: 'Shipping & delivery',
      text: 'Delivery fees, free shipping threshold and processing times.',
      icon: Truck,
      href: `/dashboard/stores/${store._id}/edit#commerce`,
    },
    {
      title: 'Payment preferences',
      text: 'Cash on delivery and online checkout settings.',
      icon: CreditCard,
      href: `/dashboard/stores/${store._id}/edit#commerce`,
    },
  ];

  return (
    <div>
      <div className="merchant-page-heading">
        <div>
          <span className="merchant-eyebrow">MULTI-STORE WORKSPACE</span>
          <h1>Stores &amp; settings.</h1>
          <p>
            Managing {stores.length} store{stores.length === 1 ? '' : 's'} under {user?.email}.
            Switch stores anytime or launch a new one.
          </p>
        </div>
        <Link href="/dashboard/stores/new" className="merchant-primary">
          <Plus size={16} />
          Create new store
        </Link>
      </div>

      <section className="merchant-stores-grid" aria-label="Your stores">
        {stores.map((item) => (
          <StoreManagementCard
            key={item._id}
            item={item}
            isActiveWorkspace={item._id === store._id}
            onSelect={() => setSelectedStoreId(item._id)}
            onCustomize={() => {
              setSelectedStoreId(item._id);
              router.push('/dashboard/storefront');
            }}
          />
        ))}
      </section>

      <div className="merchant-section-divider">
        <span>
          <Globe size={14} />
          Active store settings · <strong>{store.name}</strong>
        </span>
      </div>

      <div
        className="merchant-stat-grid"
        style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))' }}
      >
        {options.map((option) => (
          <Link key={option.title} href={option.href} className="merchant-panel merchant-settings-tile">
            <span className="merchant-settings-tile-icon">
              <option.icon size={19} />
            </span>
            <h2>{option.title}</h2>
            <p>{option.text}</p>
            <span className="merchant-settings-tile-arrow">
              Open <ArrowUpRight size={15} />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
