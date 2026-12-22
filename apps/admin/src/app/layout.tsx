import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import './workspace.css';
import { Providers } from '@/components/providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Admin Dashboard',
  description: 'Multi-store ecommerce admin panel',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
