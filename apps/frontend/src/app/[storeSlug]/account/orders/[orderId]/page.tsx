"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Download, ExternalLink, Package } from 'lucide-react';
import type { Order } from '@repo/types';
import { useStore } from '@/lib/store-context';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const TERMINAL_ORDER_STATUSES = ['delivered', 'cancelled', 'refunded'];

const safeExternalUrl = (value?: string) => {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
};

export default function CustomerOrderDetailPage() {
  const { orderId, storeSlug } = useParams<{ orderId: string; storeSlug: string }>();
  const { store, isLoading: storeLoading } = useStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const stopPollingRef = useRef(false);

  useEffect(() => {
    if (storeLoading || !store?._id || !orderId) return;
    let active = true;
    stopPollingRef.current = false;

    const load = () => {
      if (stopPollingRef.current) return;
      api
        .get<Order>(`/orders/${encodeURIComponent(orderId)}?storeId=${encodeURIComponent(store._id)}`)
        .then((data) => {
          if (!active) return;
          if (String(data.storeId) !== String(store._id)) {
            stopPollingRef.current = true;
            setError('Order not found in this store.');
            return;
          }
          setOrder(data);
          setError('');
          if (TERMINAL_ORDER_STATUSES.includes(data.status)) {
            stopPollingRef.current = true;
          }
        })
        .catch((reason: any) => {
          if (!active) return;
          if ([401, 403, 404].includes(reason?.status)) {
            stopPollingRef.current = true;
          }
          setError(reason.message || 'Unable to load this order.');
        });
    };

    void load();
    const timer = window.setInterval(() => {
      if (!stopPollingRef.current && document.visibilityState === 'visible') void load();
    }, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [orderId, store?._id, storeLoading]);

  if (error) {
    return (
      <div className="space-y-4">
        <p className="text-red-600 dark:text-red-400">{error}</p>
        <Link href={`/${storeSlug}/account/orders`} className="inline-flex items-center gap-2 text-sm underline">
          <ArrowLeft className="h-4 w-4" /> Back to orders
        </Link>
      </div>
    );
  }
  if (!order) return <p className="text-gray-500">Loading order...</p>;

  const trackingUrl = safeExternalUrl(order.fulfillment?.trackingUrl);
  const printInvoice = () => window.print();

  return (
    <div className="space-y-8 print:text-black">
      <Link
        href={`/${storeSlug}/account/orders`}
        className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-current print:hidden"
      >
        <ArrowLeft className="h-4 w-4" /> Back to orders
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-gray-500">Order #{order.orderNumber}</p>
          <h2 className="mt-1 text-3xl font-bold capitalize">{order.status}</h2>
          <p className="mt-2 text-gray-500">Placed {new Date(order.createdAt).toLocaleString('en-IN')}</p>
        </div>
        <Button variant="outline" className="rounded-full print:hidden" onClick={printInvoice}>
          <Download className="mr-2 h-4 w-4" /> Print order receipt
        </Button>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="border border-gray-200 p-5 dark:border-white/10">
          <p className="text-xs font-bold uppercase text-gray-400">Payment</p>
          <p className="mt-2 font-semibold capitalize">{order.paymentStatus} · {order.paymentMethod}</p>
          <p className="mt-1 break-all text-xs text-gray-500">
            {order.paymentMethod === 'cod' ? 'Cash on delivery' : order.transactionId || 'Awaiting confirmation'}
          </p>
        </div>
        <div className="border border-gray-200 p-5 dark:border-white/10">
          <p className="text-xs font-bold uppercase text-gray-400">Total</p>
          <p className="mt-2 text-xl font-bold">₹{order.total.toLocaleString('en-IN')}</p>
          <p className="mt-1 text-xs text-gray-500">
            Subtotal ₹{(order.subtotal ?? order.total).toLocaleString('en-IN')} · Shipping{' '}
            {order.shipping ? `₹${order.shipping.toLocaleString('en-IN')}` : 'Free'}
            {order.discount ? ` · Discount -₹${order.discount.toLocaleString('en-IN')}` : ''}
          </p>
        </div>
        <div className="border border-gray-200 p-5 dark:border-white/10">
          <p className="text-xs font-bold uppercase text-gray-400">Tracking</p>
          <p className="mt-2 font-semibold">{order.fulfillment?.carrier || 'Not dispatched yet'}</p>
          {order.fulfillment?.trackingNumber && (
            <p className="mt-1 text-xs text-gray-500">AWB: {order.fulfillment.trackingNumber}</p>
          )}
          {trackingUrl && (
            <a
              href={trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-sm underline"
            >
              Track parcel <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
      <section>
        <h3 className="text-xl font-bold">Items</h3>
        <div className="mt-4 divide-y border-y border-gray-200 dark:divide-white/10 dark:border-white/10">
          {order.items.map((item) => (
            <div key={`${item.productId}-${item.variantId || ''}`} className="flex gap-4 py-5">
              {item.image ? (
                <img src={item.image} alt={item.name} className="h-20 w-20 bg-gray-100 object-cover" />
              ) : (
                <Package className="h-20 w-20 p-6" />
              )}
              <div className="flex-1">
                <p className="font-semibold">{item.name}</p>
                <p className="text-sm text-gray-500">
                  Qty {item.quantity}
                  {item.sku ? ` · ${item.sku}` : ''}
                </p>
              </div>
              <p className="font-semibold">₹{item.total.toLocaleString('en-IN')}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="font-bold">Delivery address</h3>
          <p className="mt-3 text-sm text-gray-500">
            {order.shippingAddress.firstName} {order.shippingAddress.lastName}
            <br />
            {order.shippingAddress.address1}
            {order.shippingAddress.address2 ? (
              <>
                <br />
                {order.shippingAddress.address2}
              </>
            ) : null}
            <br />
            {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
            <br />
            {order.shippingAddress.country}
          </p>
        </div>
        <div>
          <h3 className="font-bold">Order timeline</h3>
          <div className="mt-3 space-y-4">
            {order.statusHistory
              ?.slice()
              .reverse()
              .map((entry, index) => (
                <div key={`${entry.status}-${index}`} className="border-l-2 pl-4">
                  <p className="font-semibold capitalize">{entry.status}</p>
                  {entry.note && <p className="text-sm text-gray-500">{entry.note}</p>}
                  <p className="text-xs text-gray-400">{new Date(entry.at).toLocaleString('en-IN')}</p>
                </div>
              ))}
          </div>
        </div>
      </section>
      <footer className="border-t pt-5 text-xs text-gray-500">
        Receipt for order {order.orderNumber}. Customer: {order.customer.name} ({order.customer.email}).
      </footer>
    </div>
  );
}
