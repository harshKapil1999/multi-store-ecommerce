'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Package,
  ShoppingBag,
  IndianRupee,
  Grid3x3,
  Plus,
  Paintbrush,
  Check,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useSelectedStore } from '@/contexts/store-context';
import { useAuth } from '@/hooks/useAuth';
import { useOrders } from '@/hooks/useOrders';
import { apiClient } from '@/lib/api-client';
export default function Dashboard() {
  const { store, stores, selectedStoreId } = useSelectedStore();
  const { user } = useAuth();
  const { data: orders, isLoading: ordersLoading } = useOrders(selectedStoreId || undefined, {
    limit: 5,
  });
  const { data: stats, error } = useQuery({
    queryKey: ['store-stats', selectedStoreId],
    enabled: !!selectedStoreId,
    queryFn: async () => (await apiClient.get(`/stores/${selectedStoreId}/stats`)).data.data,
  });
  if (!store) return null;
  const cards = [
    {
      label: 'Sales collected',
      value: stats ? `₹${stats.revenue.toLocaleString('en-IN')}` : '—',
      description: 'Paid orders, including collected COD',
      icon: IndianRupee,
    },
    {
      label: 'Orders received',
      value: stats?.orders ?? '—',
      description: 'Every order in your store',
      icon: ShoppingBag,
    },
    {
      label: 'Products',
      value: stats?.products ?? '—',
      description: 'Your growing product catalog',
      icon: Package,
    },
    {
      label: 'Collections',
      value: stats?.categories ?? '—',
      description: 'Help customers find their favourites',
      icon: Grid3x3,
    },
  ];
  const tasks = [
    {
      title: 'Make your storefront yours',
      description: 'Update your homepage, menu and brand.',
      href: '/dashboard/storefront',
      done: !!store.homeSections?.length,
    },
    {
      title: 'Add your first products',
      description: 'Photos, prices and stock, all in one place.',
      href: '/dashboard/products/new',
      done: (stats?.products || 0) > 0,
    },
    {
      title: 'Review your business details',
      description: 'Check support, shipping and payment preferences.',
      href: `/dashboard/stores/${store._id}/edit`,
      done: !!store.commerce?.businessAddress,
    },
  ];
  return (
    <div className="merchant-overview">
      <div className="merchant-page-heading">
        <div>
          <span className="merchant-eyebrow">YOUR BUSINESS AT A GLANCE</span>
          <h1>
            Hello, {user?.name?.split(' ')[0] || 'shopkeeper'}{' '}
            <span className="merchant-wave">✳</span>
          </h1>
          <p>Here’s how things are looking at {store.name}.</p>
        </div>
        <div className="merchant-heading-actions">
          {stores.length > 1 && (
            <Link className="merchant-secondary" href="/dashboard/stores">
              All stores ({stores.length})
            </Link>
          )}
          <Link className="merchant-primary" href="/dashboard/products/new">
            <Plus size={17} />
            Add a product
          </Link>
        </div>
      </div>
      {error && (
        <div role="alert" className="merchant-notice">
          We couldn’t load store totals. Refresh to try again.
        </div>
      )}
      {stats?.reviewOrders > 0 && (
        <Link className="merchant-notice" href="/dashboard/orders">
          <AlertCircle size={18} />
          {stats.reviewOrders} paid orders need an inventory check before dispatch.
          <ArrowRight size={17} />
        </Link>
      )}
      <div className="merchant-stat-grid">
        {cards.map((card) => (
          <div className="merchant-panel merchant-stat" key={card.label}>
            <div>
              <span>{card.label}</span>
              <card.icon size={18} />
            </div>
            <strong>{card.value}</strong>
            <small>{card.description}</small>
          </div>
        ))}
      </div>
      <div className="merchant-overview-grid">
        <section className="merchant-panel merchant-recent">
          <div className="merchant-panel-heading">
            <div>
              <h2>Recent orders</h2>
              <p>A little care goes a long way.</p>
            </div>
            <Link href="/dashboard/orders">
              View all
              <ArrowUpRight size={15} />
            </Link>
          </div>
          {ordersLoading ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3].map((row) => (
                <div key={row} className="h-14 animate-pulse rounded-lg bg-muted" />
              ))}
            </div>
          ) : orders?.data?.length ? (
            <div className="merchant-order-list">
              {orders.data.slice(0, 5).map((order: any) => (
                <Link key={order._id} href={`/dashboard/orders/${order._id}`}>
                  <span className="merchant-order-icon">
                    <ShoppingBag size={19} />
                  </span>
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <small>
                      {order.customer?.name || order.customer?.email || 'Guest customer'}
                    </small>
                  </div>
                  <span className="merchant-order-status">{order.status}</span>
                  <b>₹{Number(order.total).toLocaleString('en-IN')}</b>
                </Link>
              ))}
            </div>
          ) : (
            <div className="merchant-empty merchant-orders-empty">
              <span className="merchant-empty-icon">
                <ShoppingBag size={28} />
              </span>
              <h3>Your next order starts here.</h3>
              <p>
                Once a customer places an order, you’ll find everything you need to fulfil it here.
              </p>
              <Link href="/dashboard/products">
                Get your products ready
                <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </section>
        <section className="merchant-store-card">
          <span className="merchant-eyebrow">YOUR LITTLE CORNER OF THE INTERNET</span>
          <div className="merchant-store-card-art">
            <StoreArtwork />
          </div>
          <h2>{store.name}</h2>
          <p>
            Your storefront, your way.
            <br />
            Keep it fresh. Make it feel like you.
          </p>
          <Link className="merchant-primary" href="/dashboard/storefront">
            <Paintbrush size={17} />
            Customize storefront
            <ArrowUpRight size={16} />
          </Link>
        </section>
      </div>
      <section className="merchant-panel merchant-checklist">
        <div className="merchant-panel-heading">
          <div>
            <h2>A good place to start</h2>
            <p>Small steps for a store you’re proud of.</p>
          </div>
          <span>
            {tasks.filter((task) => task.done).length} / {tasks.length} ready
          </span>
        </div>
        <div className="merchant-task-grid">
          {tasks.map((task, index) => (
            <Link href={task.href} key={task.title}>
              <span className={task.done ? 'merchant-task-done' : 'merchant-task-number'}>
                {task.done ? <Check size={17} /> : String(index + 1).padStart(2, '0')}
              </span>
              <h3>{task.title}</h3>
              <p>{task.description}</p>
              <span className="merchant-task-link">
                {task.done ? 'Review details' : 'Get started'}
                <ArrowRight size={15} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
function StoreArtwork() {
  return (
    <div className="merchant-mini-store">
      <div className="merchant-mini-awning">
        {[1, 2, 3, 4, 5].map((i) => (
          <i key={i} />
        ))}
      </div>
      <div className="merchant-mini-window">
        <span />
        <span />
        <span />
      </div>
      <div className="merchant-mini-door" />
    </div>
  );
}
