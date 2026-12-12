import { DEFAULT_COMMERCE_SETTINGS } from '@repo/types';
import { PolicyPage } from '@/components/policies/PolicyPage';
import { pageMetadata } from '@/lib/seo';
export const metadata = pageMetadata('Shipping & delivery', 'Shipping & delivery for shopping with Crabtile in India.', '/shipping-policy');
export default function Page() {
  return (
    <main id="main-content">
      <PolicyPage slug="shipping-policy" settings={DEFAULT_COMMERCE_SETTINGS} />
    </main>
  );
}
