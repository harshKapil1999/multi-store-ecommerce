'use client';

import type { Store, CategoryWithChildren } from '@repo/types';
import React from 'react';
import { StoreProvider } from '@/lib/store-context';
import { ChaiHeader, ChaiFooter } from './ChaiShell';
import { SanctuaryHeader, SanctuaryFooter } from './SanctuaryShell';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

interface StoreLayoutProps {
  children: React.ReactNode;
  storeSlug: string;
  initialStore?: Store;
  initialCategories?: CategoryWithChildren[];
}

export function StoreLayout({
  children,
  storeSlug,
  initialStore,
  initialCategories,
}: StoreLayoutProps) {
  const template = initialStore?.theme?.template;
  const themeClass =
    template === 'chai'
      ? 'chai-store '
      : template === 'sanctuary'
        ? 'sanctuary-store '
        : '';

  return (
    <StoreProvider
      key={storeSlug}
      slug={storeSlug}
      initialStore={initialStore}
      initialCategories={initialCategories}
    >
      <div
        className={`${themeClass}min-h-screen flex flex-col bg-white dark:bg-black text-black dark:text-white font-sans antialiased selection:bg-black selection:text-white dark:selection:bg-white dark:selection:text-black`}
      >
        {template === 'chai' ? (
          <ChaiHeader />
        ) : template === 'sanctuary' ? (
          <SanctuaryHeader />
        ) : (
          <Navbar />
        )}
        <main id="main-content" className="flex-1">
          {children}
        </main>
        {template === 'chai' ? (
          <ChaiFooter />
        ) : template === 'sanctuary' ? (
          <SanctuaryFooter />
        ) : (
          <Footer />
        )}
      </div>
    </StoreProvider>
  );
}
