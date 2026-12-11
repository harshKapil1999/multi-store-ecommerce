'use client';
import Link from 'next/link';
import { Settings, Paintbrush, Truck, CreditCard, Globe, ArrowUpRight } from 'lucide-react';
import { useSelectedStore } from '@/contexts/store-context';
import { useToggleStore } from '@/hooks/useStores';
export default function Stores() {
  const { store } = useSelectedStore();
  const toggle = useToggleStore(store?._id || '');
  if (!store) return null;
  const options = [
    {
      title: 'Business & store details',
      text: 'Your name, address, contact information and store address.',
      icon: Settings,
      href: `/dashboard/stores/${store._id}/edit`,
    },
    {
      title: 'Storefront & branding',
      text: 'Homepage sections, navigation, announcements and footer.',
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
      text: 'Cash on delivery and customer checkout settings.',
      icon: CreditCard,
      href: `/dashboard/stores/${store._id}/edit#commerce`,
    },
  ];
  return (
    <div>
      <div className="merchant-page-heading">
        <div>
          <span className="merchant-eyebrow">THE DETAILS THAT KEEP THINGS RUNNING</span>
          <h1>Store settings.</h1>
          <p>Everything behind {store.name}, in one place.</p>
        </div>
      </div>
      <div className="merchant-panel merchant-form" style={{ marginBottom: 24 }}>
        <div className="merchant-panel-heading" style={{ padding: 0, border: 0 }}>
          <div>
            <h2>
              <Globe size={18} className="inline mr-2" />
              {store.name}
            </h2>
            <p>
              {store.platformSuspended
                ? 'Suspended by platform'
                : store.isActive
                  ? 'Your store is open for business.'
                  : 'Your store is paused for customers.'}
            </p>
          </div>
          <button
            className="merchant-secondary"
            disabled={toggle.isPending || store.platformSuspended}
            onClick={() => toggle.mutate(!store.isActive)}
          >
            {toggle.isPending ? 'Updating…' : store.isActive ? 'Pause store' : 'Open store'}
          </button>
        </div>
      </div>
      <div
        className="merchant-stat-grid"
        style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))' }}
      >
        {options.map((option) => (
          <Link key={option.title} href={option.href} className="merchant-panel merchant-form">
            <option.icon size={23} color="#829674" />
            <h2 style={{ fontSize: 15 }}>{option.title}</h2>
            <p>{option.text}</p>
            <ArrowUpRight size={18} />
          </Link>
        ))}
      </div>
    </div>
  );
}
