'use client';
import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { storeHref } from '@repo/utils';
import { Menu, X, ShoppingBag, Search, UserRound, Heart } from 'lucide-react';
import { useStore } from '@/lib/store-context';
import { useCart } from '@/lib/cart-store';
import { useWishlist } from '@/lib/wishlist-store';

const subscribeEmpty = () => () => {};
const getTrue = () => true;
const getFalse = () => false;

function LotusEmblem({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="sanctuary-emblem"
    >
      <circle cx="20" cy="20" r="18.25" stroke="currentColor" strokeWidth="1" opacity="0.45" />
      <path
        d="M20 7.5C22.6 12.2 22.6 18 20 22.8C17.4 18 17.4 12.2 20 7.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M20 22.8C16.2 20.6 12.2 17.2 10.6 12.8C14.8 14.3 18.2 17.6 20 22.8Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M20 22.8C23.8 20.6 27.8 17.2 29.4 12.8C25.2 14.3 21.8 17.6 20 22.8Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M11 24.5C14.5 23.2 17.6 24.2 20 26.8C22.4 24.2 25.5 23.2 29 24.5"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <circle cx="20" cy="29.8" r="1.65" fill="currentColor" />
    </svg>
  );
}

function SanctuaryWordmark({
  name,
  subtitle,
  href,
}: {
  name: string;
  subtitle?: string;
  href: string;
}) {
  const words = name.trim().split(/\s+/);
  const hasMultiple = words.length > 1;
  const topLine = subtitle || (hasMultiple ? words.slice(0, -1).join(' ') : 'SACRED HIMALAYAN');
  const mainWord = hasMultiple ? words.at(-1) : name;

  return (
    <Link className="sanctuary-wordmark" href={href}>
      <LotusEmblem size={32} />
      <span className="sanctuary-wordmark-text">
        <span className="sanctuary-wordmark-eyebrow">{topLine}</span>
        <strong>
          {mainWord}
          <span className="sanctuary-wordmark-dot">.</span>
        </strong>
      </span>
    </Link>
  );
}

export function SanctuaryHeader() {
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(subscribeEmpty, getTrue, getFalse);
  const { store } = useStore();
  const count = useCart((s) => (store ? s.getItemCount(store._id) : 0));
  const wishlistCount = useWishlist((s) =>
    store ? s.items.filter((item) => item.storeId === store._id).length : 0
  );

  if (!store) return null;
  const base = `/${store.slug}`;
  const links = store.navigation || [];
  const safeCount = mounted ? count : 0;
  const safeWishlistCount = mounted ? wishlistCount : 0;

  return (
    <>
      {store.topBar?.isVisible && store.topBar.message && (
        <div
          className="sanctuary-announcement"
          style={
            store.topBar.backgroundColor
              ? { backgroundColor: store.topBar.backgroundColor }
              : undefined
          }
        >
          <span className="sanctuary-announcement-gem" aria-hidden="true">
            ✦
          </span>
          <span>{store.topBar.message}</span>
          <span className="sanctuary-announcement-gem" aria-hidden="true">
            ✦
          </span>
        </div>
      )}
      <header className="sanctuary-header">
        <SanctuaryWordmark
          name={store.name}
          subtitle={store.topBar?.text || undefined}
          href={base}
        />
        <nav aria-label="Main navigation" className="sanctuary-desktop-nav">
          {links.map((link, index) => (
            <Link key={index} href={storeHref(link.href || `${base}/products`, store.slug)}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="sanctuary-header-actions">
          <Link href={`${base}/search`} aria-label="Search sacred beads and malas">
            <Search size={19} strokeWidth={1.6} />
          </Link>
          <Link
            href={`${base}/wishlist`}
            aria-label={`Wishlist with ${safeWishlistCount} items`}
            className="sanctuary-bag"
          >
            <Heart size={19} strokeWidth={1.6} />
            {safeWishlistCount > 0 && <span>{safeWishlistCount}</span>}
          </Link>
          <Link href={`${base}/account`} aria-label="Your account">
            <UserRound size={19} strokeWidth={1.6} />
          </Link>
          <Link
            href={`${base}/bag`}
            aria-label={`Shopping bag with ${safeCount} items`}
            className="sanctuary-bag"
          >
            <ShoppingBag size={19} strokeWidth={1.6} />
            {safeCount > 0 && <span>{safeCount}</span>}
          </Link>
          <button
            type="button"
            className="sanctuary-menu-toggle"
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={22} strokeWidth={1.6} /> : <Menu size={22} strokeWidth={1.6} />}
          </button>
        </div>
      </header>
      {open && (
        <nav className="sanctuary-mobile-nav" aria-label="Mobile navigation">
          {links.map((link, index) => (
            <Link
              key={index}
              href={storeHref(link.href || `${base}/products`, store.slug)}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

export function SanctuaryFooter() {
  const { store } = useStore();
  if (!store) return null;
  const base = `/${store.slug}`;

  return (
    <footer className="sanctuary-footer">
      <div className="sanctuary-footer-ornament" aria-hidden="true">
        <span />
        <LotusEmblem size={24} />
        <span />
      </div>
      <div className="sanctuary-footer-grid">
        <div className="sanctuary-footer-brand">
          <SanctuaryWordmark
            name={store.name}
            subtitle={store.topBar?.text || undefined}
            href={base}
          />
          <p>{store.description}</p>
        </div>
        {store.footer?.sections?.map((section, index) => (
          <div key={index}>
            <h2>{section.title}</h2>
            {section.links.map((link, linkIndex) => (
              <Link key={linkIndex} href={storeHref(link.href, store.slug)}>
                {link.label}
              </Link>
            ))}
          </div>
        ))}
        <div>
          <h2>Seeker care</h2>
          {store.commerce?.supportEmail && (
            <a href={`mailto:${store.commerce.supportEmail}`}>{store.commerce.supportEmail}</a>
          )}
          {store.commerce?.supportPhone && (
            <a href={`tel:${store.commerce.supportPhone}`}>{store.commerce.supportPhone}</a>
          )}
          {store.commerce?.businessAddress && <p>{store.commerce.businessAddress}</p>}
          {store.footer?.bottomLinks?.map((link, index) => (
            <Link key={index} href={storeHref(link.href, store.slug)}>
              {link.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="sanctuary-footer-bottom">
        <span>{store.footer?.copyright || `© ${new Date().getFullYear()} ${store.name}`}</span>
        <span>India · INR ₹ · Ethically Sourced Natural Rudraksha</span>
      </div>
      <p className="sanctuary-footer-note">
        Every Rudraksha is a natural botanical seed of <em>Elaeocarpus ganitrus</em>; slight
        variations in shade, size, and mukhi contours are signs of genuine natural origin.
      </p>
    </footer>
  );
}
