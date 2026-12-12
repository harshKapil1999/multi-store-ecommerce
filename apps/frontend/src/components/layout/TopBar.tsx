"use client";

import { storeHref } from '@repo/utils';
import { useStore } from '@/lib/store-context';
import Link from 'next/link';

function getReadableTextColor(hex?: string) {
  const clean = (hex || '#F5F5F5').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return '#111111';
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.52 ? '#FFFFFF' : '#111111';
}

export function TopBar() {
  const { store } = useStore();

  if (!store?.topBar?.isVisible) return null;

  const { logo, text, message, links, backgroundColor } = store.topBar;
  const bg = backgroundColor || '#F5F5F5';
  const fg = getReadableTextColor(bg);

  return (
    <div
      className="relative w-full min-h-9 flex items-center justify-between gap-3 px-4 md:px-8 py-1.5 text-[11px] font-medium transition-colors"
      style={{
        backgroundColor: bg,
        color: fg,
      }}
    >
      {/* Left side: Logo or Text */}
      <div className="flex items-center gap-4 min-w-0 shrink-0">
        {logo ? (
          <img src={logo} alt={store.name} className="h-4 w-auto opacity-90" />
        ) : text ? (
          <span className="uppercase tracking-tight opacity-85 truncate max-w-[140px]">{text}</span>
        ) : null}
      </div>

      {/* Middle: Promotion Message */}
      {message && (
        <div className="flex-1 min-w-0 px-2 text-center md:absolute md:left-1/2 md:-translate-x-1/2 md:max-w-[55%]">
          <p className="truncate">{message}</p>
        </div>
      )}

      {/* Right side: Links */}
      <div className="hidden sm:flex items-center gap-3 shrink-0">
        {links?.map((link, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <Link
              href={storeHref(link.href, store.slug)}
              className="hover:underline opacity-90"
            >
              {link.label}
            </Link>
            {idx < links.length - 1 && (
              <span className="opacity-40">|</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
