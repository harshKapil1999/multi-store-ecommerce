'use client';
import Link from 'next/link';
import { storeHref } from '@repo/utils';
import { useStore } from '@/lib/store-context';
export function Footer() {
  const { store } = useStore();
  if (!store) return null;
  const base = `/${store.slug}`;
  return (
    <footer className="bg-[#142523] px-5 pb-8 pt-14 text-white md:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href={base} className="text-2xl font-bold tracking-tight">
              {store.logo ? (
                <img src={store.logo} alt={store.name} className="h-12 max-w-48 object-contain" />
              ) : (
                store.name
              )}
            </Link>
            {store.description && (
              <p className="mt-4 text-sm leading-6 text-white/60">{store.description}</p>
            )}
            <p className="mt-4 text-sm leading-6 text-white/60">
              {store.commerce?.businessAddress}
            </p>
            {store.commerce?.supportEmail && (
              <a
                className="mt-4 block text-sm underline underline-offset-4"
                href={`mailto:${store.commerce.supportEmail}`}
              >
                {store.commerce.supportEmail}
              </a>
            )}
            {store.commerce?.supportPhone && (
              <a className="mt-2 block text-sm" href={`tel:${store.commerce.supportPhone}`}>
                {store.commerce.supportPhone}
              </a>
            )}
          </div>
          {store.footer?.sections?.map((section, index) => (
            <div key={index}>
              <h2 className="mb-5 text-sm font-semibold">{section.title}</h2>
              <ul className="space-y-3 text-sm text-white/60">
                {section.links.map((link, linkIdx) => (
                  <li key={linkIdx}>
                    <Link href={storeHref(link.href, store.slug)} className="hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h2 className="mb-5 text-sm font-semibold">Your account</h2>
            <ul className="space-y-3 text-sm text-white/60">
              <li>
                <Link href={`${base}/account/orders`} className="hover:text-white transition-colors">Your orders</Link>
              </li>
              <li>
                <Link href={`${base}/account`} className="hover:text-white transition-colors">Your account</Link>
              </li>
              {store.footer?.bottomLinks?.map((link, index) => (
                <li key={index}>
                  <Link href={storeHref(link.href, store.slug)} className="hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/50">
          <span>{store.footer?.copyright || `© ${new Date().getFullYear()} ${store.name}`}</span>
          <span>India · INR (₹)</span>
        </div>
      </div>
    </footer>
  );
}
