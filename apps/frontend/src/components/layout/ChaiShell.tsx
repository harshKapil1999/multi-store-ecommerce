'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Menu, X, ShoppingBag, Search, UserRound } from 'lucide-react';
import { useStore } from '@/lib/store-context';
import { useCart } from '@/lib/cart-store';

function Wordmark({ name, logo, href }: { name: string; logo?: string; href: string }) {
  const words = name.split(' ');
  return (
    <Link className="chai-wordmark" href={href}>
      {logo ? (
        <img src={logo} alt={name} style={{ maxHeight: 56, maxWidth: 180 }} />
      ) : (
        <>
          <span>{words.slice(0, -1).join(' ')}</span>
          <strong>
            {words.at(-1)}
            <span className="chai-wordmark-dot">.</span>
          </strong>
        </>
      )}
    </Link>
  );
}
export function ChaiHeader() {
  const [open, setOpen] = useState(false);
  const { store } = useStore();
  const count = useCart((s) => (store ? s.getItemCount(store._id) : 0));
  if (!store) return null;
  const base = `/${store.slug}`;
  const links = store.navigation || [];
  return (
    <>
      {store.topBar?.isVisible && (
        <div
          className="chai-announcement"
          style={{ backgroundColor: store.topBar.backgroundColor }}
        >
          {store.topBar.message}
        </div>
      )}
      <header className="chai-header">
        <Wordmark name={store.topBar?.text || store.name} logo={store.logo} href={base} />
        <nav aria-label="Main navigation" className="chai-desktop-nav">
          {links.map((link, index) => (
            <Link key={index} href={link.href || `${base}/products`}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="chai-header-actions">
          <Link href={`${base}/search`} aria-label="Search products">
            <Search size={20} />
          </Link>
          <Link href={`${base}/account`} aria-label="Your account">
            <UserRound size={20} />
          </Link>
          <Link
            href={`${base}/bag`}
            aria-label={`Shopping bag with ${count} items`}
            className="chai-bag"
          >
            <ShoppingBag size={20} />
            {count > 0 && <span>{count}</span>}
          </Link>
          <button
            className="chai-menu-toggle"
            onClick={() => setOpen(!open)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>
      {open && (
        <nav className="chai-mobile-nav" aria-label="Mobile navigation">
          {links.map((link, index) => (
            <Link key={index} href={link.href || `${base}/products`} onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
export function ChaiFooter() {
  const { store } = useStore();
  if (!store) return null;
  const base = `/${store.slug}`;
  return (
    <footer className="chai-footer">
      <div className="chai-footer-grid">
        <div>
          <Wordmark name={store.name} logo={store.logo} href={base} />
          <p>{store.description}</p>
        </div>
        {store.footer?.sections?.map((section, index) => (
          <div key={index}>
            <h2>{section.title}</h2>
            {section.links.map((link, index) => (
              <Link key={index} href={link.href}>
                {link.label}
              </Link>
            ))}
          </div>
        ))}
        <div>
          <h2>Say hello</h2>
          {store.commerce?.supportEmail && (
            <a href={`mailto:${store.commerce.supportEmail}`}>{store.commerce.supportEmail}</a>
          )}
          {store.commerce?.supportPhone && (
            <a href={`tel:${store.commerce.supportPhone}`}>{store.commerce.supportPhone}</a>
          )}
          <p>{store.commerce?.businessAddress}</p>
          {store.footer?.bottomLinks?.map((link, index) => (
            <Link key={index} href={link.href}>
              {link.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="chai-footer-bottom">
        <span>{store.footer?.copyright || `© ${new Date().getFullYear()} ${store.name}`}</span>
        <span>India · INR ₹</span>
      </div>
      <p className="chai-photo-credit">
        Garden photography:{' '}
        <a href="https://commons.wikimedia.org/wiki/File:Tea_garden_at_Nagri_in_the_Kangra_Valley_of_Himachal_Pradesh,_India.jpg">
          UnpetitproleX / Wikimedia Commons
        </a>{' '}
        · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · Displayed
        with cropping. Product images are illustrative.
      </p>
    </footer>
  );
}
